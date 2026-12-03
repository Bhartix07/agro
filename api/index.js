const express=require('express');
const app=express();
const path=require('path');
const cors=require('cors');
const bodyParser=require('body-parser');
const mongoose=require('mongoose');
const dotenv=require('dotenv');
dotenv.config();

const {GoogleGenAI} = require('@google/genai');
const {rateLimit} = require('express-rate-limit');
const User=require('./models/User.js');
const Place=require('./models/Place.js');
const Booking=require('./models/Booking.js');
const {generateChatReply, getChatProviderFailure, validateMessages} = require('./chatbot');
const jwt=require('jsonwebtoken');
const CookieParser=require('cookie-parser');
const imageDownloader=require('image-downloader');
const multer=require('multer');
const  mime=require('mime-types');
const fs = require('fs');
const bcrypt = require('bcrypt');
const stripe = process.env.STRIPE_SECRET_KEY
  ? require('stripe')(process.env.STRIPE_SECRET_KEY)
  : null;


const {S3Client, PutObjectCommand} = require('@aws-sdk/client-s3');

const clientDistPath = path.join(__dirname, '../client/dist');
const mongoUrl = process.env.MONGO_URL;
const jwtSecret = process.env.JWT_SECRET;
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8000';
const geminiApiKey = process.env.GEMINI_API_KEY;
const geminiModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const geminiClient = geminiApiKey ? new GoogleGenAI({apiKey: geminiApiKey}) : null;
const cookieOptions = process.env.NODE_ENV === 'production'
  ? { httpOnly: true, secure: true, sameSite: 'none' }
  : { httpOnly: true, sameSite: 'lax' };

app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);

app.use(cors({
  credentials: true,
  origin: frontendUrl,
}));


// app.use(cors());

app.use(express.json());
app.use(CookieParser());
app.use('/uploads', express.static(__dirname+'/uploads'));
app.use(bodyParser.urlencoded({extended:true}));

mongoose.set('strictQuery', false);

function getUserDataFromReq(req) {
  return new Promise((resolve, reject) => {
    const token = req.cookies?.token;
    if (!token) {
      const error = new Error('Not authenticated');
      error.name = 'AuthenticationError';
      reject(error);
      return;
    }

    jwt.verify(token, jwtSecret, {}, (err, userData) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(userData);
    });
  });
}

function isAuthenticationError(error) {
  return ['AuthenticationError', 'JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError']
    .includes(error?.name);
}
app.get('/test',(req,res)=>{
    res.send('Hello World');
})

const chatRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {error: 'Too many chat messages. Please try again in a minute.'},
});

app.post('/chat', chatRateLimit, async (req, res) => {
  if (!geminiClient) {
    return res.status(503).json({error: 'AI chat is not configured. Set GEMINI_API_KEY on the API service.'});
  }

  let messages;
  try {
    messages = validateMessages(req.body?.messages);
  } catch (error) {
    return res.status(400).json({error: error.message});
  }

  try {
    const reply = await generateChatReply(messages, geminiClient, geminiModel);
    return res.json({reply});
  } catch (error) {
    const providerStatus = Number(error?.status);
    console.error('Gemini chat request failed:', providerStatus || error?.name || 'unknown error');
    const failure = getChatProviderFailure(error);
    return res.status(failure.status).json({error: failure.message});
  }
});

app.get('/chat/status', (req, res) => {
  res.json({keyPresent: Boolean(geminiClient)});
});

app.post('/register', async (req,res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = req.body?.password;

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || !password.trim()) {
    return res.status(400).json({error: 'Enter your name, a valid email address, and a password.'});
  }

  try {
    const existingUser = await User.findOne({email});
    if (existingUser) {
      return res.status(409).json({error: 'An account with this email already exists. Please log in.'});
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({name, email, password: hashedPassword});
    return res.status(201).json({id: user._id, name: user.name, email: user.email});
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({error: 'An account with this email already exists. Please log in.'});
    }
    console.error('Failed to register user:', error.name || 'unknown error');
    return res.status(500).json({error: 'Registration could not be completed. Please try again.'});
  }
})

app.post('/login', async (req,res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = req.body?.password;
    if (!email || typeof password !== 'string' || !password) {
      return res.status(400).json({error: 'Enter your email and password.'});
    }

    try {
      const emailPattern = new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
      const userDoc = await User.findOne({email: emailPattern});
      if (!userDoc) {
        return res.status(401).json({error: 'Invalid email or password'});
      }

      const passOk = userDoc.password.startsWith('$2')
        ? await bcrypt.compare(password, userDoc.password)
        : password === userDoc.password;
      if (!passOk) {
        return res.status(401).json({error: 'Invalid email or password'});
      }

      const token = jwt.sign({
        email:userDoc.email,
        id:userDoc._id,
        name:userDoc.name
      }, jwtSecret);
      const user = userDoc.toObject();
      delete user.password;
      return res.cookie('token', token, cookieOptions).json(user);
    } catch (error) {
      console.error('Failed to log in user:', error.name || 'unknown error');
      return res.status(500).json({error: 'Login could not be completed. Please try again.'});
    }
  });
  

  app.get('/profile',async (req,res)=>{
    const {token}=req.cookies;
    if (!token) {
      return res.sendStatus(204);
    }

    try {
      const userData = jwt.verify(token, jwtSecret);
      const user = await User.findById(userData.id);
      if (!user) {
        return res.status(401).json({error: 'Not authenticated'});
      }
      return res.json(user);
    } catch (error) {
      if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
        return res.status(401).json({error: 'Not authenticated'});
      }
      console.error('Failed to load profile:', error.name || 'unknown error');
      return res.status(500).json({error: 'Failed to load profile'});
    }
  });


  app.post('/logout',(req,res)=>{
    res.cookie('token', '', {...cookieOptions, maxAge: 0}).json(true);
  })

  app.post('/upload-by-link', async (req,res) => {
    const {link} = req.body;
    console.log("Image Downloaded")
    console.log(link);
    const newName = 'photo' + Date.now() + '.jpg';
    await imageDownloader.image({
      url: link,
      dest: __dirname + '/uploads/' + newName,
    });
    res.json(newName);
  });

  const photosMiddleware = multer({dest:'uploads/'});
app.post('/upload', photosMiddleware.array('photos', 100), async (req,res) => {
  const uploadedFiles = [];
  for (let i = 0; i < req.files.length; i++) {
    const {path,originalname,mimetype} = req.files[i];
    const parts=originalname.split('.');
    const ext=parts[parts.length-1];
    console.log(ext);
    console.log(path);
    console.log(parts);
    const newPath=path+'.'+ext;
    fs.renameSync(path,newPath);
    console.log(newPath);
    console.log(path);
    console.log(newPath.replace('uploads/',""));
     uploadedFiles.push(newPath.replace('uploads/',""));
  }
  res.json(uploadedFiles);
});

app.post('/places', (req,res) => {
  console.log(req.body);
  const {token} = req.cookies;
  const {
    title,address,addedPhotos,description,price,
    perks,extraInfo,checkIn,checkOut,maxGuests,
  } = req.body;
  if(token){
  jwt.verify(token, jwtSecret, {}, async (err, userData) => {
    if (err) throw err;
    const placeDoc = await Place.create({
      owner:userData.id,price,
      title,address,photos:addedPhotos,description,
      perks,extraInfo,checkIn,checkOut,maxGuests,
    });
    console.log("Place Created")
    res.json(placeDoc);
  });
}
});

app.get('/user-places', (req,res) => {
  const {token} = req.cookies;
  jwt.verify(token, jwtSecret, {}, async (err, userData) => {
    const {id} = userData;
    res.json( await Place.find({owner:id}) );
  });
});

app.get('/places/:id', async (req,res) => {
  const {id} = req.params;
  res.json(await Place.findById(id));
});

app.put('/places', async (req,res) => {
  const {token} = req.cookies;
  const {
    id, title,address,addedPhotos,description,
    perks,extraInfo,checkIn,checkOut,maxGuests,price,
  } = req.body;
  jwt.verify(token, jwtSecret, {}, async (err, userData) => {
    if (err) throw err;
    const placeDoc = await Place.findById(id);
    if (userData.id === placeDoc.owner.toString()) {
      placeDoc.set({
        title,address,photos:addedPhotos,description,
        perks,extraInfo,checkIn,checkOut,maxGuests,price,
      });
      await placeDoc.save();
      res.json('ok');
    }
  });
});

app.get('/places', async (req,res) => {
  res.json( await Place.find() );
});

app.post('/bookings', async (req, res) => {
  try {
    const userData = await getUserDataFromReq(req);
    const {
      place,checkIn,checkOut,numberOfGuests,name,phone,price,
    } = req.body;
    const booking = await Booking.create({
      place,checkIn,checkOut,numberOfGuests,name,phone,price,
      user:userData.id,
    });
    return res.json(booking);
  } catch (error) {
    if (isAuthenticationError(error)) {
      return res.status(401).json({error: 'Not authenticated'});
    }
    console.error('Failed to create booking:', error.name || 'unknown error');
    return res.status(500).json({error: 'Failed to create booking'});
  }
});



app.get('/bookings', async (req,res) => {
  try {
    const userData = await getUserDataFromReq(req);
    const bookings = await Booking.find({user:userData.id}).populate('place');
    return res.json(bookings);
  } catch (error) {
    if (isAuthenticationError(error)) {
      return res.status(401).json({error: 'Not authenticated'});
    }
    console.error('Failed to load bookings:', error.name || 'unknown error');
    return res.status(500).json({error: 'Failed to load bookings'});
  }
});

app.post('/payment', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Payment service is not configured' });
  }

  let status, error;
  const { token, amount } = req.body;
  const a=100;

  try {
    const source = await stripe.sources.create({
      type: 'card',
      token: token.id,
    });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100,
      currency: 'inr',
      source: source.id,
    });         

    console.log('Payment successful');
    status = 'success';
  } catch (error) {
    console.log(error);   
    status = 'Failure';   
  }

  res.json({ error, status });
});

app.use(express.static(clientDistPath));
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }

  res.sendFile(path.join(clientDistPath, 'index.html'), (error) => {
    if (error) next(error);
  });
});

async function startServer() {
  if (!mongoUrl) {
    console.error('MONGO_URL must be configured.');
    process.exitCode = 1;
    return;
  }
  if (!jwtSecret) {
    console.error('JWT_SECRET must be configured.');
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(mongoUrl);
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.name, error.code || 'connection failure');
    process.exitCode = 1;
    return;
  }

  try {
    await User.init();
    const indexes = await User.collection.indexes();
    const obsoleteNameIndexes = indexes.filter((index) =>
      index.unique && Object.keys(index.key).length === 1 && index.key.name === 1
    );
    for (const index of obsoleteNameIndexes) {
      await User.collection.dropIndex(index.name);
    }
  } catch (error) {
    console.error('Failed to prepare user indexes:', error.name, error.code || '');
    process.exitCode = 1;
    await mongoose.disconnect();
    return;
  }

  console.log('MongoDB Connected');
  const port = process.env.PORT || 5000;
  app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
  });
}

startServer();