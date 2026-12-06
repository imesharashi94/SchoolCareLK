'use strict';
// Firebase emulator/optional Blaze entry point; Netlify shares the same service.
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { dispatch } = require('./service');
exports.schoolcare = onCall({region:'asia-south1',maxInstances:10,timeoutSeconds:60},async request=>{
  try{return await dispatch(request);}catch(e){
    const allowed=['invalid-argument','permission-denied','unauthenticated','failed-precondition','already-exists','resource-exhausted','aborted'];
    // Do not log request bodies, credentials, profile data or health descriptions.
    throw new HttpsError(allowed.includes(e.code)?e.code:'internal',allowed.includes(e.code)?e.code:'service-unavailable',allowed.includes(e.code)?e.details:undefined);
  }
});
