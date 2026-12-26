# BrakeTrace

[Open the interactive demo](https://salmankm9202.github.io/BrakeTrace.html) · [Frontend source](app.jsx) · [Portfolio](https://salmankm9202.github.io/)

## React 19 workspace

Import an optional reference drive and compare event counts at four thresholds. Set a minimum event duration to suppress short excursions. Processing remains in the browser.

The compiled interface is included for immediate use. To change the UI, edit `app.jsx` and `styles.css`, then rebuild with Node.js 24 and npm.

```sh
npm ci
npm run build
```

The build embeds dependencies and the sample data into `index.html`. This keeps the interface usable offline. The React components render from local state and derived metrics.

Inspect vehicle speed logs and find sustained deceleration in a drive. Runs offline in a single HTML file, with no external network requests, account or data uploads.

![Comparison workspace](preview.png)

## Try the synthetic drive

Download [index.html](./index.html) using GitHub’s **Download raw file** button and open it in a browser.

1. Start with the 120-second synthetic drive. At 3 m/s² the dashboard highlights four events.
2. Select **55 s** in the event table to inspect the speed drop from 96 to 25 km/h. Drag the slider or click the chart to inspect individual samples.
3. Raise the threshold to 4 m/s². The 88-second event disappears because its average deceleration is about 3.89 m/s².
4. Export the remaining events as CSV, including their timestamps, speeds, peak deceleration and detection threshold.

## Import a speed log

Choose **Sample CSV** for a full sample, or save this as a CSV file and select **Drive CSV**.

```csv
time_s,speed_kmh
0,72
1,54
2,36
4,36
```

Expected at 3 m/s² — one event from 0 to 2 seconds with a peak of 5 m/s², and 50 m total distance.

Use two unquoted columns with decimal points, increasing nonnegative timestamps (minimum spacing 0.1 ms) and speeds from 0 to 600 km/h. Limits are 2 MB and 50,000 samples.

## How it works

- Convert the speed drop between consecutive samples to m/s and divide by elapsed seconds. Merge adjacent intervals meeting the threshold into one event.
- Integrate speed with the trapezoidal rule to estimate distance even when sampling is irregular.
- Render the trace with SVG. All processing stays in browser memory.

Speed alone cannot identify pedal use or the cause of a slowdown. Noise can create false events, and gaps can hide short peaks. This is an exploratory tool for recorded data, unsuitable for safety decisions.

## Run the tests

Run `node --test test.cjs` with Node.js 20 or later. The suite exercises the analysis functions directly from the HTML file, covering irregular sampling, threshold equality, event grouping and invalid input.
