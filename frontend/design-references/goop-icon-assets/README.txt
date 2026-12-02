GOOP ICON ASSETS

Three concepts, each in light and dark variants: paired-wings, soft-orbit, wing-loop.
These are clean vector reinterpretations of the six small icons in the concept board, not exact crops or the large 3D artwork.

Each theme folder contains:
- icon.svg: rounded-square tile, blue on white (light) or white on navy (dark).
- mark.svg: transparent standalone symbol in the same foreground color.
- icon PNGs: 16, 32, 48, 64, 128, 180, 192, 256 and 512 pixels.
- transparent mark PNGs: 32, 64, 256, 512 and 1024 pixels.
- favicon.ico: 16, 32, 48, 64, 128 and 256 pixel frames.

Each concept also includes favicon-adaptive.svg: transparent blue mark that becomes white under a dark color scheme.
White transparent marks need a dark background. Theme names describe the intended background.

INSTALLATION EXAMPLE
Copy your chosen theme folder files into your site's public directory, then add:
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="apple-touch-icon" href="/icon-180.png">

To use the transparent adaptive favicon, copy favicon-adaptive.svg too and use it instead of /icon.svg above.

Colors: periwinkle #627EEA, navy #252C46, white #FFFFFF.
All SVGs contain editable vector paths, no embedded raster images or font dependencies.
preview.png shows the six tile variants and actual 16/32/48 pixel exports.
