# vector/ : picture -> code
`vectorize.py in.png out.svg [colors] [scale]` traces an AI-drawn picture into layered SVG (one path per flat colour).
Result (tested on Aryan): body, hoodie, trousers and boots trace well and become recolourable code (change one fill = new outfit colour).
Fails on: small face details (eyes, mouth), and soft gradient backgrounds (banding).
Plan: trace body/clothes/hair into the library; draw faces with ONE shared parametric eye/mouth set (colour + shape params).
