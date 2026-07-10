# Run

To run: 
- Start `tsgo` in watch mode: `tsgo script.ts -w --strict --target esnext --module esnext --ignoreConfig`
- Then serve using anything, for ex: `python -m http.server 3000`

``` sh
tsgo script.ts -w --strict --target esnext --module esnext --ignoreConfig --outDir dist &  python -m http.server 3001
```
