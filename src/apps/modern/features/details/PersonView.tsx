import FavoriteBorderRounded from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import React, { type FC, useMemo, useState } from 'react';

import Artwork from 'apps/modern/components/media/Artwork';
import { openMenu } from 'apps/modern/components/media/itemMenu';
import MediaRow from 'apps/modern/components/media/MediaRow';
import { usePageCrumbs, usePageHero } from 'apps/modern/components/shell/ShellContext';
import { getArt } from 'apps/modern/utils/media';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

import { usePersonCredits, useUserDataToggles } from './useDetailsData';

const OVERVIEW_CLAMP_CHARS = 420;

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

const yearsBetween = (from: Date, to: Date) => {
    let years = to.getFullYear() - from.getFullYear();
    const beforeBirthday = to.getMonth() < from.getMonth() || (to.getMonth() === from.getMonth() && to.getDate() < from.getDate());
    if (beforeBirthday) years--;
    return years;
};

/** Born (with age), died and birthplace, each once. */
const PersonFacts: FC<{ person: BaseItemDto }> = ({ person }) => {
    const facts: { label: string, value: string }[] = [];
    const born = person.PremiereDate ? new Date(person.PremiereDate) : undefined;
    const died = person.EndDate ? new Date(person.EndDate) : undefined;

    if (born) {
        const age = yearsBetween(born, died ?? new Date());
        facts.push({
            label: globalize.translate('LabelBorn'),
            value: died ? formatDate(person.PremiereDate!) : `${formatDate(person.PremiereDate!)} · ${globalize.translate('ValueAge', age)}`
        });
    }
    if (died) {
        facts.push({
            label: globalize.translate('LabelDied'),
            value: born ? `${formatDate(person.EndDate!)} · ${globalize.translate('ValueAge', yearsBetween(born, died))}` : formatDate(person.EndDate!)
        });
    }
    if (person.ProductionLocations?.length) {
        facts.push({ label: globalize.translate('LabelBirthPlace'), value: person.ProductionLocations.join(', ') });
    }

    if (!facts.length) return null;

    return (
        <dl className='uiFacts uiPerson-facts'>
            {facts.map(f => (
                <div key={f.label} className='uiFacts-item'>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                </div>
            ))}
        </dl>
    );
};

const PersonOverview: FC<{ text: string }> = ({ text }) => {
    const isLong = text.length > OVERVIEW_CLAMP_CHARS;
    const [ isOpen, setIsOpen ] = useState(false);

    return (
        <div className='uiPerson-overview'>
            <p className={isLong && !isOpen ? 'uiDetails-overview uiPerson-overview-clamped' : 'uiDetails-overview'}>{text}</p>
            {isLong && (
                <button type='button' className='uiTextButton' onClick={() => setIsOpen(open => !open)} aria-expanded={isOpen}>
                    {globalize.translate(isOpen ? 'ShowLess' : 'ShowMore')}
                </button>
            )}
        </div>
    );
};

/** A person: portrait, facts and biography, then what they appear in, one row per kind. */
const PersonView: FC<{ item: BaseItemDto }> = ({ item }) => {
    const { api } = useApi();
    const { favorite } = useUserDataToggles(item);
    const { data: credits, isPending } = usePersonCredits(item);
    const isFavorite = !!item.UserData?.IsFavorite;
    const portrait = getArt(api, item, 'Primary', 640);

    usePageCrumbs(useMemo(() => [ { label: item.Name ?? '' } ], [ item.Name ]));
    usePageHero(false);

    const rows = useMemo(() => {
        const byKind = (kind: BaseItemKind) => credits?.filter(c => c.Type === kind) ?? [];
        return [
            { title: globalize.translate('Movies'), items: byKind(BaseItemKind.Movie), shape: 'poster' as const },
            { title: globalize.translate('Shows'), items: byKind(BaseItemKind.Series), shape: 'poster' as const },
            { title: globalize.translate('Episodes'), items: byKind(BaseItemKind.Episode), shape: 'landscape' as const },
            { title: globalize.translate('MusicVideos'), items: byKind(BaseItemKind.MusicVideo), shape: 'landscape' as const }
        ];
    }, [ credits ]);

    const links = item.ExternalUrls?.filter(u => u.Url) ?? [];

    return (
        <div className='uiPage uiPerson'>
            <section className='uiPerson-header'>
                <div className='uiPerson-portrait uiRise'>
                    {portrait ? <Artwork art={portrait} eager /> : <PersonRounded className='uiPerson-portraitIcon' aria-hidden='true' />}
                </div>
                <div className='uiPerson-text'>
                    <h1 className='uiPerson-name uiRise'>{item.Name}</h1>
                    <div className='uiRise' style={{ '--ui-rise-index': 1 } as React.CSSProperties}>
                        <PersonFacts person={item} />
                    </div>
                    <div className='uiPerson-actions uiRise' style={{ '--ui-rise-index': 2 } as React.CSSProperties}>
                        <button
                            type='button'
                            className='uiActionButton'
                            aria-pressed={isFavorite}
                            onClick={() => favorite.mutate(isFavorite)}
                            disabled={favorite.isPending}
                        >
                            {isFavorite ? <FavoriteRounded className='uiFavoriteOn' fontSize='small' /> : <FavoriteBorderRounded fontSize='small' />}
                            <span>{globalize.translate('Favorite')}</span>
                        </button>
                        <button
                            type='button'
                            className='uiActionButton'
                            onClick={e => openMenu(item, e.currentTarget)}
                            aria-haspopup='menu'
                        >
                            <MoreHorizRounded fontSize='small' />
                            <span>{globalize.translate('ButtonMore')}</span>
                        </button>
                    </div>
                    {item.Overview && (
                        <div className='uiRise' style={{ '--ui-rise-index': 3 } as React.CSSProperties}>
                            <PersonOverview text={item.Overview} />
                        </div>
                    )}
                    {!!links.length && (
                        <p className='uiPerson-links uiRise' style={{ '--ui-rise-index': 4 } as React.CSSProperties}>
                            {links.map(link => (
                                <a key={link.Url} className='uiLink' href={link.Url!} target='_blank' rel='noopener noreferrer'>{link.Name}</a>
                            ))}
                        </p>
                    )}
                </div>
            </section>

            {isPending ?
                <MediaRow title={globalize.translate('Movies')} isLoading /> :
                rows.map(row => (
                    <MediaRow key={row.title} title={row.title} items={row.items} shape={row.shape} className='uiRise' />
                ))}
        </div>
    );
};

export default PersonView;
