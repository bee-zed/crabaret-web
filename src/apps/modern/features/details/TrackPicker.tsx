import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import type { MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client/models/media-source-info';
import type { MediaStream } from '@jellyfin/sdk/lib/generated-client/models/media-stream';
import React, { type FC, useMemo } from 'react';

import globalize from 'lib/globalize';

/** Only what the person has touched on this page. The rest is up to the server, which knows what they chose before. */
export interface TrackSelection {
    mediaSourceId?: string | null
    audioStreamIndex?: number | null
    subtitleStreamIndex?: number | null
}

interface SelectFieldProps {
    label: string
    value: string
    onChange: (value: string) => void
    options: { value: string, label: string }[]
}

const SelectField: FC<SelectFieldProps> = ({ label, value, onChange, options }) => (
    <label className='uiSelectField'>
        <span className='uiSelectField-label'>{label}</span>
        <span className='uiSelectField-control'>
            <select value={value} onChange={e => onChange(e.target.value)}>
                {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <ExpandMoreRounded className='uiSelectField-chevron' aria-hidden='true' />
        </span>
    </label>
);

/** "English · Stereo · AAC" from a stream, without the server's repeated words. */
const describeStream = (stream: MediaStream) => {
    if (stream.Title && stream.DisplayTitle && stream.DisplayTitle.startsWith(stream.Title)) return stream.DisplayTitle;
    return stream.DisplayTitle ?? stream.Title ?? stream.Language ?? `#${stream.Index}`;
};

interface TrackPickerProps {
    item: BaseItemDto
    value: TrackSelection
    onChange: (value: TrackSelection) => void
}

/**
 * Version, audio and subtitles for what Play starts. Each picker shows only when there is a choice to make,
 * and shows the server's default for that version until it is touched.
 */
const TrackPicker: FC<TrackPickerProps> = ({ item, value, onChange }) => {
    const sources = useMemo(() => item.MediaSources ?? [], [ item.MediaSources ]);
    const source: MediaSourceInfo | undefined = sources.find(s => s.Id === value.mediaSourceId) ?? sources[0];
    const streams = source?.MediaStreams ?? [];
    const audio = streams.filter(s => s.Type === 'Audio');
    const subtitles = streams.filter(s => s.Type === 'Subtitle');

    if (!source) return null;
    const showVersion = sources.length > 1;
    const showAudio = audio.length > 1;
    const showSubtitles = subtitles.length > 0;
    if (!showVersion && !showAudio && !showSubtitles) return null;

    return (
        <div className='uiTrackPicker'>
            {showVersion && (
                <SelectField
                    label={globalize.translate('LabelVersion')}
                    value={source.Id ?? ''}
                    onChange={id => onChange({ mediaSourceId: id })}
                    options={sources.map(s => ({ value: s.Id ?? '', label: s.Name ?? s.Id ?? '' }))}
                />
            )}
            {showAudio && (
                <SelectField
                    label={globalize.translate('Audio')}
                    value={String(value.audioStreamIndex ?? source.DefaultAudioStreamIndex ?? audio[0].Index)}
                    onChange={v => onChange({ ...value, audioStreamIndex: Number(v) })}
                    options={audio.map(s => ({ value: String(s.Index), label: describeStream(s) }))}
                />
            )}
            {showSubtitles && (
                <SelectField
                    label={globalize.translate('Subtitles')}
                    value={String(value.subtitleStreamIndex ?? source.DefaultSubtitleStreamIndex ?? -1)}
                    onChange={v => onChange({ ...value, subtitleStreamIndex: Number(v) })}
                    options={[
                        { value: '-1', label: globalize.translate('Off') },
                        ...subtitles.map(s => ({ value: String(s.Index), label: describeStream(s) }))
                    ]}
                />
            )}
        </div>
    );
};

export default TrackPicker;
