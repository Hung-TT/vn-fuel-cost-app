import { createAppServer } from './app.js';

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '127.0.0.1';

const server = createAppServer();

server.listen(PORT, HOST, () => {
  console.log(`Xang Viet server is running at http://${HOST}:${PORT}`);
});
