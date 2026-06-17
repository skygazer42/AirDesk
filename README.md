# AirDesk
用摄像头识别手势，把你的手变成鼠标、遥控器、画笔、3D 控制器、Agent 指挥棒

## MVP

AirDesk is a browser demo that combines:

- MediaPipe Web Hand Landmarker for 21-point webcam hand tracking.
- Local bundled MediaPipe wasm/model assets under `public/vendor/mediapipe`, so camera startup does not depend on CDN access.
- Six gesture intents: pinch, open palm, two-finger slide, fist, point, and circle.
- A Three.js task space where agent tasks behave like spatial cards.
- A local AI command palette. Set `VITE_AIRDESK_COMMAND_ENDPOINT` to POST commands to a local runner; otherwise the app uses an in-browser fallback response.

## Run

```bash
npm install
npm run dev
```

Open the Vite URL, start the camera, and use the fallback gesture pad when no webcam is available.

## Camera Troubleshooting

- Prefer `http://localhost:4174/` on the machine that has the camera attached.
- Browser camera APIs are blocked on plain HTTP network URLs such as `http://192.168.x.x:4174/`; use localhost or serve the app over HTTPS.
- The camera must be connected to the browser machine, not only the machine running the dev server.
- If an external camera is connected, press Scan cameras and choose it from Camera source before pressing Start.
- If the browser says permission was blocked, enable camera permission for the site and press Start again.

## Verify

```bash
npm test
npm run build
npm run e2e
```
