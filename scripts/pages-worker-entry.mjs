import app from "../dist/server/index.js";

const pagesWorker = {
  async fetch(request, env, context) {
    const pathname = new URL(request.url).pathname;

    if (pathname.startsWith("/assets/")) {
      return env.ASSETS.fetch(request);
    }

    return app.fetch(request, env, context);
  },
};

export default pagesWorker;
