import {initializeApp,getApps,cert} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';

let services;
export async function productionServices() {
  if(services)return services;
  // Never permit emulator tokens or emulator connections in the deployed backend.
  if(process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Invalid deployment configuration');
  const projectId=process.env.FIREBASE_PROJECT_ID,clientEmail=process.env.FIREBASE_CLIENT_EMAIL,privateKey=process.env.FIREBASE_PRIVATE_KEY;
  if(!projectId || projectId.startsWith('demo-') || !clientEmail || !privateKey)throw new Error('Missing deployment configuration');
  if(!getApps().length)initializeApp({projectId,credential:cert({projectId,clientEmail,privateKey:privateKey.replace(/\\n/g,'\n')})});
  // Initialize both server clients before loading the shared application service.
  const auth=getAuth();getFirestore();
  const {default:service}=await import('./service.js');
  services={auth,dispatch:service.dispatch};
  return services;
}

