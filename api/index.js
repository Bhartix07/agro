const express=require('express');
const app=express();
const cors=require('cors');
const bodyParser=require('body-parser');
const mongoose=require('mongoose');
const dotenv=require('dotenv');
dotenv.config();

const User=require('./models/User.js');
const Place=require('./models/Place.js');
const Booking=require('./models/Booking.js');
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

const mongoUrl = process.env.MONGO_URL;
const jwtSecret = process.env.JWT_SECRET;
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8000';
const cookieOptions = process.env.NODE_ENV === 'production'
  ? { httpOnly: true, secure: true, sameSite: 'none' }
  : { httpOnly: true, sameSite: 'lax' };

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
    jwt.verify(req.cookies.token, jwtSecret, {}, async (err, userData) => {
      if (err) throw err;
      resolve(userData);
    });
  });
}
app.get('/test',(req,res)=>{
    res.send('Hello World');
})


app.post('/register', async (req,res) => {
  const {name,email,password} = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });
  res.json(user);
})

app.post('/login', async (req,res) => {
    const {email,password} = req.body;
    const userDoc = await User.findOne({email});
    if (userDoc) {
      const passOk = userDoc.password.startsWith('$2')
        ? await bcrypt.compare(password, userDoc.password)
        : password === userDoc.password;
      if (passOk) {
        jwt.sign({
          email:userDoc.email,
          id:userDoc._id,
          name:userDoc.name
        }, jwtSecret, {}, (err,token) => {
          if (err) throw err;
          res.cookie('token', token, cookieOptions).json(userDoc);
        });
      } else {
        res.status(422).json('pass not ok');
      }
    } else {
      res.json('not found');
    }
  });
  

  app.get('/profile',async (req,res)=>{
    const {token}=req.cookies;
    if (token) {
      jwt.verify(token, jwtSecret, {}, async (err, userData) => {
        if (err) throw err;
        const user = await User.findById(userData.id);
        res.json(user)
      });
    } else {
      res.json('not found');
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
  const userData = await getUserDataFromReq(req);
  const {
    place,checkIn,checkOut,numberOfGuests,name,phone,price,
  } = req.body;
  Booking.create({
    place,checkIn,checkOut,numberOfGuests,name,phone,price,
    user:userData.id,
  }).then((doc) => {
    res.json(doc);
  }).catch((err) => {
    throw err;
  });
});



app.get('/bookings', async (req,res) => {
  const userData = await getUserDataFromReq(req);
  res.json( await Booking.find({user:userData.id}).populate('place') );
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

  console.log('MongoDB Connected');
  const port = process.env.PORT || 5000;
  app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
  });
}

startServer();