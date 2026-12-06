import adapter from '../../functions/netlify-handler.js';
import {productionServices} from '../../functions/netlify-runtime.mjs';

// Netlify supplies the verified client IP through context.
export default adapter.createHandler(productionServices);
