import {createContext, useEffect, useState} from "react";
import axios from "axios";

export const UserContext = createContext({});

export function UserContextProvider({children}) {
  const [user,setUser] = useState(null);
  const [ready,setReady] = useState(false);
  const [profileError,setProfileError] = useState('');
  useEffect(() => {
    let active = true;
    axios.get('/profile')
      .then(({data}) => {
        if (active) setUser(data && typeof data === 'object' ? data : null);
      })
      .catch((error) => {
        if (!active) return;
        setUser(null);
        if (error.response?.status !== 401) {
          console.error('Failed to check the current session:', error.message);
          setProfileError('Could not verify your session. Refresh the page and try again.');
        }
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);
  
  return (
    <UserContext.Provider value={{user,setUser,ready,profileError}}>
      {children}
    </UserContext.Provider>
  );
}