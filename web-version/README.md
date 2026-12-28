# NutriVision+ for the web

This folder is the browser version of NutriVision+, live at
[gauthaminp.github.io/NutriVisionPlus](https://gauthaminp.github.io/NutriVisionPlus/).

It is a separate copy with its own code and packages. The iPhone app in the main folder doesn't use anything in here,
so changes in one don't affect the other.

To build it:

```
cd web-version
npm install
npm run build:web
```

The result goes into `dist/`. GitHub Pages serves the live site from the `gh-pages` branch, so a new build goes live
when the contents of `dist/` are pushed there.
