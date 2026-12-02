import { API_BASE_URL } from '../api';

export default function Image({src,className},...rest) {
  console.log(src);
    src = src && src.includes('uploads') 
      ? `${API_BASE_URL}/${src}`
      : `${API_BASE_URL}/uploads/${src}`;
    return (
      <img {...rest} src={src} alt={'None'} className={className} />
    )}