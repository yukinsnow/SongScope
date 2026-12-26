// A tiny, synthetic, exportable project. No third-party tracks or media.
const JSZip = require('jszip');
const esbuild = require('esbuild');
const path = require('node:path');
module.exports = async function midiFixture() {
  const lib = { exports: {} };
  const bundle = esbuild.buildSync({ entryPoints: [path.resolve(__dirname, '../src/lib/musicx.ts')],
    bundle: true, write: false, format: 'cjs', platform: 'node' });
  new Function('module', 'exports', bundle.outputFiles[0].text)(lib, lib.exports);
  const zip = new JSZip();
  zip.file('Song/song.xml', `<Song xmlns:x="x" name="Piano test"><Attributes x:id="Root">
    <Attributes x:id="timeContext"><TempoMap><TempoMapSegment start="0" tempo="0.5" curveType="0"/></TempoMap>
    <TimeSignatureMap><TimeSignatureMapSegment start="0" numerator="4" denominator="4"/></TimeSignatureMap></Attributes>
    <List x:id="Tracks"><MediaTrack name="Piano" mediaType="Music" trackID="piano" timeFormat="2">
    <List x:id="Events"><MusicPart clipID="notes" name="Two notes" start="4" length="8" timeFormat="2"/></List>
    </MediaTrack></List></Attributes></Song>`);
  zip.file('Song/mediapool.xml', '<MediaPool xmlns:x="x"><MusicClip mediaID="notes"><Url x:id="dataPath" url="media:///Performances/notes.musicx"/></MusicClip></MediaPool>');
  zip.file('Performances/notes.musicx', lib.exports.encodeMusicx([
    { pitch: 60, start: 0, length: 2, velocity: 90 }, { pitch: 67, start: 2, length: 1, velocity: 80 },
  ]));
  zip.file('metainfo.xml', '<MetaInformation><Attribute id="Document:Generator" value="Studio Pro/8.2.0.114903"/><Attribute id="Document:FormatVersion" value="9"/></MetaInformation>');
  return zip.generateAsync({ type: 'nodebuffer' });
};
