# MVP SongRegistry — TODO

Status: In progress

1. Implement contracts/SongRegistry.sol
   - [ ] registerSong(songId, metadataURI)
   - [ ] transferOwnership(songId, newOwner) (opsional untuk MVP awal)
   - [ ] getOwner(songId)
   - [ ] events: SongRegistered(address owner, uint256 songId)

2. Add tests (tests/songregistry.test.js)
   - [ ] test registerSong stores owner & emits event
   - [ ] test cannot register same songId twice (or allows override based on design)
   - [ ] test getOwner returns proper owner

3. Hardhat setup & scripts
   - [ ] package.json scripts: "compile", "test"
   - [ ] hardhat.config.js minimal config for local testing

4. Docs
   - [ ] README.md — how to run (npx hardhat compile && npx hardhat test)

Notes:
- Work on branch: feature/mvp-songregistry
- Keep commits kecil dan deskriptif
