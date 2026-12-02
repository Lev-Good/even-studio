export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const response = await env.ASSETS.fetch(request);
    if (
      response.status === 404 &&
      request.method === "GET" &&
      !url.pathname.split("/").pop()?.includes(".")
    ) {
      return env.ASSETS.fetch(new URL("/index.html", url).toString());
    }

    return response;
  },
};
