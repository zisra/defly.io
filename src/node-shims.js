// PixiJS 4 imports Node's "url" and "path" modules. From "url" it needs these two
// functions, and "path" only for bitmap fonts, which the game does not have.
export default {
  parse: (url) => new URL(url),
  resolve: (from, to) => new URL(to, new URL(from, window.location.href)).href,
};
