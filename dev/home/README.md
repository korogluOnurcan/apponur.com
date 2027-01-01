# Home page motion

`src/home.jsx` becomes `assets/home.min.js` and `assets/home.min.css`, used by `/` and `/es/`:

- GSAP: the keyhole, the stars and the writing line
- Lenis: smooth scrolling
- React Bits (`src/reactbits`, MIT + Commons Clause): FlowingMenu, ScrollReveal and SplitText, run with Preact

After a change: `npm install` once, then `npm run build`. The text and styles are in `index.html`, `es/index.html` and
`assets/home.css`, and need no build.

The officer is a real recording, the same one as in the social videos. `assets/home/officer-ask.mp4` has three parts:
the question (0 to 4.87 s), a silent wait that loops (to 12.54 s) and "That's correct." (to the end). `home.jsx` jumps
between them, so a local test server must support Range requests; Python's `http.server` does not.
The Statue of Liberty is a stack of layers (`lesson-*.webp`) from the 3D lesson.

# PDFs

`python3 dev/pdf/build.py` from the root of the repository makes `/pdf/` again. Run it when a question or the President,
Vice President or Chief Justice changes.
