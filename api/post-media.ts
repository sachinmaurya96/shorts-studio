// Vercel runs this as a Node ES module, which needs the compiled file's extension.
import { postMediaResponse } from '../server/postMedia.js';

/** The deployed studio's X media helper, at the same path the dev server uses. */
export function GET(request: Request) {
  return postMediaResponse(request);
}
