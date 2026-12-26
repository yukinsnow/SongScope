const JSZip = require('jszip');
const { rawRack, vst3 } = require('./kontakt-fixture.cjs');

module.exports = async function kontaktSong() {
  const zip = new JSZip();
  const racks = {
    main: [
      { index: 0, channel: 1, output: 0, programs: [{ name: 'Concert Piano', gain: 0.5, pan: -0.5 }] },
      { index: 3, channel: 4, output: 2, programs: [{ name: 'Concert Piano', gain: 1, pan: 0.25 }] },
      { index: 7, channel: 18, output: 1, programs: [{ name: 'Viola', number: 5, gain: 1.49831 }, { name: 'Pizzicato', number: 9 }] },
      { index: 9, channel: 0, output: 3, programs: [{ name: 'Room', gain: 0 }] },
    ],
    single: [{ index: 6, channel: 3, programs: [{ name: 'Solo Flute', number: 7 }] }],
    unknown: [{ index: 4, channel: 88, programs: [{ name: 'Cello' }] }],
    partial: [{ index: 1, channel: 3, programs: [{ name: 'Clavinet' }] }, { index: 2, programs: [] }],
    omni: [{ index: 8, channel: 0, programs: [{ name: 'Warm Pad' }] }],
    wide: [{ index: 1, channel: 0, programs: Array.from({ length: 128 }, (_, number) =>
      ({ number, name: number ? 'Program ' + number : '弦'.repeat(170) })) }],
    empty: [],
    unlinked: [{ index: 11, channel: 0, programs: [{ name: 'Library Harp', number: 24 }] }],
    unlinkedEmpty: []
  };
  const synths = Object.entries(racks).map(([id, slots]) => {
    const path = `Presets/Synths/${id}.vstpreset`;
    zip.file(path, vst3(rawRack(slots)));
    return `<Attributes><Attributes x:id="deviceData"><UID x:id="uniqueID" uid="${id}"/></Attributes>
      <Attributes x:id="ghostData"><Attributes x:id="classInfo" name="Kontakt 8" category="Instrument"/></Attributes>
      <String x:id="presetPath" text="${path}"/><List x:id="synthChannels"><UID uid="mixer-${id}"/></List></Attributes>`;
  });
  const tracks = [], channels = [];
  function track(id, destination, attr = '', owner = '', out = '', extra = '') {
    tracks.push(`<MediaTrack name="${id}" trackID="${id}" mediaType="Music"><UID x:id="channelID" uid="ch-${id}"/></MediaTrack>`);
    channels.push(`<MusicTrackChannel ${owner}><UID x:id="uniqueID" uid="ch-${id}"/>
      <Connection x:id="instrumentOut" friendlyName="Kontakt 8" objectID="${out}/Input"/>
      ${destination ? `<Connection x:id="destination" objectID="${destination}" ${attr}/>` : ''}${extra}
      <Attributes x:id="RecordUnit" midiChannel="2"><Connection x:id="recordPort" midiChannel="2"/></Attributes>
      </MusicTrackChannel>`);
  }
  track('Piano A', 'main/MusicInput00', 'midiChannel="1"');
  track('Piano B', 'main/MusicInput00', '', 'outputChannelIndex="3"');
  track('Strings', 'main/MusicInput01', 'midiChannel="2"');
  track('No channel', 'main/MusicInput00');
  track('Flute', 'single/MusicInput00', 'midiChannel="A3"', '', 'mixer-main');
  track('No match', 'single/MusicInput00', 'midiChannel="4"');
  track('Unknown', 'unknown/MusicInput00', 'midiChannel="1"');
  track('Damaged', 'partial/MusicInput00', 'midiChannel="3"');
  track('Omni', 'omni/MusicInput00');
  track('Name only', null);
  track('Missing target', 'not-found/MusicInput00', '', '', 'mixer-main');
  track('Return only', null, '', '', 'mixer-main');
  track('Conflict', 'main/MusicInput00', 'midiChannel="3"', 'outputChannelIndex="0"');
  track('Bad port', 'main/MusicInput99', 'midiChannel="1"');
  track('Bad channel', 'main/MusicInput00', 'midiChannel="17"');
  track('Bad index', 'main/MusicInput00', 'midiChannelIndex="-1"');
  track('Double', 'main/MusicInput00', '', '', 'mixer-main', '<Connection x:id="destination" objectID="single/MusicInput00"/>');
  track('Wide', 'wide/MusicInput00');
  track('Empty', 'empty/MusicInput00');
  tracks.push(`<MediaTrack name="Archive" trackID="Archive" mediaType="Audio"><Attributes x:id="attachments"><MediaAttachment id="transform">
    <TransformedSynthState x:id="data" format="vstpreset"><Attributes x:id="ghostData"><Attributes x:id="classInfo" name="Kontakt 8"/></Attributes>
    <Url x:id="presetPath" url="media:///Presets/Synths/main.vstpreset"/></TransformedSynthState></MediaAttachment></Attributes></MediaTrack>`);
  zip.file('Song/song.xml', `<Song name="Studio • Chamber Sessions"><List x:id="Tracks">${tracks.join('')}</List></Song>`);
  zip.file('Devices/audiosynthfolder.xml', `<AudioSynthFolder>${synths.join('')}</AudioSynthFolder>`);
  zip.file('Devices/musictrackdevice.xml', `<MusicTrackDevice>${channels.join('')}</MusicTrackDevice>`);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
};
