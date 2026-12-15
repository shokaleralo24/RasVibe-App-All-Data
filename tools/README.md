# RasVibe page build (old-TV compatibility)

The live files `RasVibe Home UI.html` and `RasVibe TV UI.html` are generated from the sources in this folder,
so they run on old Android TV / phone browsers (Android 5+ WebView) as well as new ones.

Edit the `*.src.html` file, then build:

    npm i @babel/core@7 @babel/preset-env@7 babel-plugin-transform-async-to-promises core-js@3 core-js-builder@3 whatwg-fetch abortcontroller-polyfill intersection-observer terser acorn
    node build.js "RasVibe Home UI.src.html" "../RasVibe Home UI.html"
    node build.js "RasVibe TV UI.src.html"   "../RasVibe TV UI.html"
