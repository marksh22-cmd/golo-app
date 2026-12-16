# golo-app

## Contextual memory and safety

Golo keeps up to 100 recent events and 20 AI-generated reviews in this browser's local storage. With a Groq key configured, it summarizes events in two sentences after every five events. The Settings panel lets you inspect and clear this data. It is not encrypted or stored on an SD card.

Background audio is not analyzed or sent to the AI. Battery level and distance are unavailable without ESP32 telemetry, so autonomous movement stays disabled; commanded movement is tracked as unverified.