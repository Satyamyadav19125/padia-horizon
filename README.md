# Padia Horizon

The Android app for field agents and clients of Padia Horizon. Version 0.17, a demo.

## What is in it
- **Field agent**: daily tasks, monitoring of AWD pipes, enrolling farmers, corrections, guidelines and AWD training, with a spoken summary on the pages.
- **Client**: the project, its fields on the map and the reports.
- **Team**: under development.

## This is a demo
- Farmers, phone numbers and readings are examples. Places and roads are real.
- To sign in, choose a username; the example password is filled in.
- There is no server yet. Nothing is saved or sent: closing the app resets everything.
- Satellite pictures are loaded from the internet.

## Install it on a phone
1. On an Android phone (Android 7 or newer), open the [latest release](https://github.com/anordinarylefty-sketch/padia-horizon/releases/latest) and tap `Padia-Horizon-0.17.apk`.
2. Open the downloaded file. If Android asks, allow your browser to install apps.
3. Open Padia Horizon, choose Field agent or Client, choose a username and sign in.

It does not run on an iPhone. The green **Code** button on GitHub gives the source code, not the app.

## Build
Needs Java 17 or newer and the Android SDK 36.

```
./gradlew assembleRelease
./gradlew testDebugUnitTest
```

The app is in `app/build/outputs/apk/release`. It is signed with the test key of the computer that builds it; the Play Store needs a real key.

## Where things are
All code is in `app/src/main/java/earth/padiahorizon/horizon`, in Kotlin, without libraries.

| File | What it holds |
|---|---|
| `App.kt` | Opening pages, going back, sheets, camera page |
| `Field.kt` | Sign in and the field agent's pages |
| `Client.kt` | The client's pages |
| `Enroll.kt`, `Form.kt` | Enrollment pages and their questions |
| `Data.kt` | The example day |
| `Words.kt` | The spoken sentences |
| `Geo.kt`, `Sat.kt` | Maps and satellite pictures |
| `Ui.kt`, `Art.kt` | Buttons, boxes, text and drawings |

Pictures, voice and places are in `app/src/main/assets`.

Maps: roads and fields © OpenStreetMap contributors. Satellite pictures: Esri.

## Two repositories
The shared repository (anordinarylefty-sketch) and the copy that Vercel builds (Satyamyadav19125) have the same content. `.github/workflows/send-to-other.yml` sends each push to the other one, in both directions. It needs the secret `SYNC_KEY` in both. `.github/workflows/bring-from-other.yml` needs no key: in both repositories it looks for new work in the other one and brings it in. It is set to every 10 minutes, but GitHub often starts it hours later. Both only add and never overwrite or delete. To take a change back, make a new commit that reverts it; an older version never replaces a newer one.
