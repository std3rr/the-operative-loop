# Media register

No media files have been added yet.

Use `audio/` for short MP3 or Ogg playback files, `images/` for optimized WebP or PNG images and `icons/` for self-contained SVGs. Prefer lowercase descriptive names. Keep large editing masters and frequent binary revisions outside normal Git history. Evaluate [Git LFS](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage) for large files that need versioning.

## Before publishing

- Check permission for public distribution of the actual file, including use in forks. Record attribution and any restrictions separately from the code license. Keep receipts and private account information out of Git.
- For generated audio, note the service, creation date, plan at creation and source material. Check [Suno's usage guidance](https://help.suno.com/en/articles/2410177-can-i-distribute-my-songs-to-spotify-etc) and applicable terms. Commercial playback permission alone does not establish a right to relicense the audio. Use a link or a placeholder if rights remain unclear.
- Confirm SVGs contain no scripts or remote dependencies. Remove private image metadata. Provide text labels for icons and a visual equivalent for sound cues.
- Add a row for each shipped asset. Include a credit file if its terms require one.

| File | Creator and source | Date and plan if applicable | Terms and evidence | Required credit | Use in game |
| --- | --- | --- | --- | --- | --- |

## Generated during play · v0.2

No external audio or images are needed. The clock click, logic trace and pulse waveform come from the game code. The pulse bank uses the local key `operative-loop.pulses.02`. Example recipe for A3:

```json
{"model":"delayed-not","steps":2,"voice":"pulse-adaptive-v1","hz":220}
```

The [simulation rules](../docs/SIMULATION.md) specify the conversion from clock to waveform. Only finite frequencies between 0.5 and 880 Hz and recognized model versions load. The bank retains the latest four distinct frequencies. Volume and audio permissions are separate from the recipe.
