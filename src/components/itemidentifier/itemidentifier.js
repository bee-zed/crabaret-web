import escapeHtml from 'escape-html';
import { getItemLookupApi } from '@jellyfin/sdk/lib/utils/api/item-lookup-api';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';

import dialogHelper from '../dialogHelper/dialogHelper';
import loading from '../loading/loading';
import globalize from '../../lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import scrollHelper from '../../scripts/scrollHelper';
import layoutManager from '../layoutManager';
import focusManager from '../focusManager';
import browser from '../../scripts/browser';
import '../../elements/emby-input/emby-input';
import '../../elements/emby-checkbox/emby-checkbox';
import '../../elements/emby-button/paper-icon-button-light';
import '../formdialog.scss';
import 'material-design-icons-iconfont';
import '../cardbuilder/card.scss';
import toast from '../toast/toast';
import template from './itemidentifier.template.html';
import datetime from '../../scripts/datetime';
import { remoteSearch } from '@/utils/remoteSearch';

const enableFocusTransform = !browser.slow && !browser.edge;

let currentItem;
let currentItemType;
let currentServerId;
let currentResolve;
let currentReject;
let hasChanges = false;
let currentSearchResult;

/** The server answers sooner. This is for a connection that hangs. */
const LONGEST_WAIT = 60000;

/** Shows that something is going on, but never without end */
async function withLoading(request, showCircle = loading.show) {
    let timer;
    showCircle();
    try {
        return await Promise.race([
            request,
            new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error('no answer')), LONGEST_WAIT);
            })
        ]);
    } finally {
        clearTimeout(timer);
        loading.hide();
    }
}

/** What went wrong, in the server's own words if it has any */
function getReason(error) {
    const { response } = error;
    if (typeof response?.data === 'string' && response.headers?.['content-type']?.startsWith('text/plain')) return response.data;
    if (response?.status === 404 || response?.status === 405) return globalize.translate('IdentifyNotSupported');
    return globalize.translate(response ? 'ErrorDefault' : 'MessageUnableToConnectToServer');
}

function showMessage(page, text) {
    for (const elem of page.querySelectorAll('.identifyMessage')) {
        elem.textContent = text;
    }
}

/** Shows one of the three steps */
function showStep(page, step) {
    for (const name of ['popupIdentifyForm', 'identificationSearchResults', 'identifyOptionsForm']) {
        page.querySelector(`.${name}`).classList.toggle('hide', name !== step);
    }
    page.querySelector('.dialogContentInner').classList.toggle('dialog-content-centered', step !== 'identificationSearchResults');
    showMessage(page, '');
}

/** Pictures may come through the server itself, with an address that begins there */
function getImageUrl(result) {
    const url = result.ImageUrl;
    return escapeHtml(url?.startsWith('/') ? ServerConnections.getApi(currentServerId).getUri(url) : url || '');
}

async function searchForIdentificationResults(page) {
    let lookupInfo = {
        ProviderIds: {}
    };

    let i;
    let length;
    const identifyField = page.querySelectorAll('.identifyField');
    let value;
    for (i = 0, length = identifyField.length; i < length; i++) {
        value = identifyField[i].value;

        if (value) {
            if (identifyField[i].type === 'number') {
                value = parseInt(value, 10);
            }

            lookupInfo[identifyField[i].getAttribute('data-lookup')] = value;
        }
    }

    let hasId = false;

    const txtLookupId = page.querySelectorAll('.txtLookupId');
    for (i = 0, length = txtLookupId.length; i < length; i++) {
        value = txtLookupId[i].value;

        if (value) {
            hasId = true;
        }
        lookupInfo.ProviderIds[txtLookupId[i].getAttribute('data-providerkey')] = value;
    }

    showMessage(page, '');
    if (!hasId && !lookupInfo.Name) {
        showMessage(page, globalize.translate('PleaseEnterNameOrId'));
        return;
    }

    lookupInfo = {
        SearchInfo: lookupInfo
    };

    if (currentItem?.Id) {
        lookupInfo.ItemId = currentItem.Id;
    } else {
        lookupInfo.IncludeDisabledProviders = true;
    }

    const api = ServerConnections.getApi(currentServerId);
    let results;
    try {
        ({ data: results } = await withLoading(remoteSearch(api, currentItemType, lookupInfo)));
    } catch (e) {
        console.error('[itemidentifier] search failed', e);
        showMessage(page, getReason(e));
        return;
    }

    if (!results?.length) {
        showMessage(page, globalize.translate('IdentifyNothingFound'));
        return;
    }
    showIdentificationSearchResults(page, results);
}

function showIdentificationSearchResults(page, results) {
    const identificationSearchResults = page.querySelector('.identificationSearchResults');

    showStep(page, 'identificationSearchResults');

    let html = '';
    let i;
    let length;
    for (i = 0, length = results.length; i < length; i++) {
        const result = results[i];
        html += getSearchResultHtml(result, i);
    }

    const elem = page.querySelector('.identificationSearchResultList');
    elem.innerHTML = html;

    function onSearchImageClick() {
        const index = parseInt(this.getAttribute('data-index'), 10);

        const currentResult = results[index];

        if (currentItem != null) {
            showIdentifyOptions(page, currentResult);
        } else {
            finishFindNewDialog(page, currentResult);
        }
    }

    const searchImages = elem.querySelectorAll('.card');
    for (i = 0, length = searchImages.length; i < length; i++) {
        searchImages[i].addEventListener('click', onSearchImageClick);
    }

    if (layoutManager.tv) {
        focusManager.autoFocus(identificationSearchResults);
    }
}

function finishFindNewDialog(dlg, identifyResult) {
    currentSearchResult = identifyResult;
    hasChanges = true;
    loading.hide();

    dialogHelper.close(dlg);
}

function showIdentifyOptions(page, identifyResult) {
    const identifyOptionsForm = page.querySelector('.identifyOptionsForm');
    showStep(page, 'identifyOptionsForm');
    page.querySelector('#chkIdentifyReplaceImages').checked = true;
    void showOwn(page);

    currentSearchResult = identifyResult;

    const lines = [];
    lines.push(escapeHtml(identifyResult.Name));

    if (identifyResult.ProductionYear) {
        lines.push(datetime.toLocaleString(identifyResult.ProductionYear, { useGrouping: false }));
    }

    let resultHtml = lines.join('<br/>');

    if (identifyResult.ImageUrl) {
        resultHtml = `<div style="display:flex;align-items:center;"><img src="${getImageUrl(identifyResult)}" alt="" style="max-height:240px;" /><div style="margin-left:1em;">${resultHtml}</div>`;
    }

    page.querySelector('.selectedSearchResult').innerHTML = resultHtml;

    focusManager.focus(identifyOptionsForm.querySelector('.btnSubmit'));
}

function getSearchResultHtml(result, index) {
    // TODO move card creation code to Card component

    let html = '';
    let cssClass = 'card scalableCard';
    let cardBoxCssClass = 'cardBox';
    let padderClass;

    if (currentItemType === 'Episode') {
        cssClass += ' backdropCard backdropCard-scalable';
        padderClass = 'cardPadder-backdrop';
    } else if (currentItemType === 'MusicAlbum' || currentItemType === 'MusicArtist') {
        cssClass += ' squareCard squareCard-scalable';
        padderClass = 'cardPadder-square';
    } else {
        cssClass += ' portraitCard portraitCard-scalable';
        padderClass = 'cardPadder-portrait';
    }

    if (layoutManager.tv) {
        cssClass += ' show-focus';

        if (enableFocusTransform) {
            cssClass += ' show-animation';
        }
    }

    cardBoxCssClass += ' cardBox-bottompadded';

    html += `<button type="button" class="${cssClass}" data-index="${index}">`;
    html += `<div class="${cardBoxCssClass}">`;
    html += '<div class="cardScalable">';
    html += `<div class="${padderClass}"></div>`;

    html += '<div class="cardContent searchImage">';

    if (result.ImageUrl) {
        html += `<div class="cardImageContainer coveredImage" style="background-image:url('${getImageUrl(result)}');"></div>`;
    } else {
        html += `<div class="cardImageContainer coveredImage defaultCardBackground defaultCardBackground1"><div class="cardText cardCenteredText">${escapeHtml(result.Name)}</div></div>`;
    }
    html += '</div>';
    html += '</div>';

    let numLines = 3;
    if (currentItemType === 'MusicAlbum') {
        numLines++;
    }

    const lines = [result.Name];

    lines.push(result.SearchProviderName);

    if (result.AlbumArtist) {
        lines.push(result.AlbumArtist.Name);
    }
    if (result.ProductionYear) {
        lines.push(result.ProductionYear);
    }

    for (let i = 0; i < numLines; i++) {
        if (i === 0) {
            html += '<div class="cardText cardText-first cardTextCentered">';
        } else {
            html += '<div class="cardText cardText-secondary cardTextCentered">';
        }
        html += escapeHtml(lines[i] || '') || '&nbsp;';
        html += '</div>';
    }

    html += '</div>';
    html += '</button>';
    return html;
}

/** What an .nfo file or a picture beside the film says is never replaced, and the page says so before anything is chosen */
async function showOwn(page) {
    const elem = page.querySelector('.identifyOwn');
    elem.textContent = '';
    try {
        const api = ServerConnections.getApi(currentServerId);
        const { data: own } = await api.axiosInstance.get(api.getUri(`/Crabaret/Own/${currentItem.Id}`), {
            headers: { Authorization: api.authorizationHeader }
        });
        const lines = [];
        if (own.Fields?.length) {
            lines.push(globalize.translate('IdentifyOwn', own.Fields.map(field => globalize.translate(`IdentifyOwn${field}`)).join(', ')));
        }
        if (own.Below) lines.push(globalize.translate('IdentifyOwnBelow'));
        elem.textContent = lines.join(' ');
    } catch {
        // Not a Crabaret server
    }
}

async function submitIdentficationResult(page) {
    const replaceAllImages = page.querySelector('#chkIdentifyReplaceImages').checked;

    const api = ServerConnections.getApi(currentServerId);
    try {
        await withLoading(getItemLookupApi(api).applySearchCriteria({
            itemId: currentItem.Id,
            remoteSearchResult: currentSearchResult,
            replaceAllImages
        }));
    } catch (e) {
        console.error('[itemidentifier] failed to apply the result', e);
        showMessage(page, getReason(e));
        return;
    }

    hasChanges = true;
    toast(globalize.translate(currentItemType === 'Series' ? 'IdentifyDoneSeries' : 'IdentifyDone'));
    dialogHelper.close(page);
}

async function showIdentificationForm(page, item) {
    const api = ServerConnections.getApi(currentServerId);
    let idList = [];
    try {
        ({ data: idList } = await withLoading(getItemLookupApi(api).getExternalIdInfos({ itemId: item.Id })));
    } catch (e) {
        console.error('[itemidentifier] failed to get the kinds of number', e);
        showMessage(page, getReason(e));
    }

    let html = '';
    for (let i = 0, length = idList.length; i < length; i++) {
        const idInfo = idList[i];

        const id = `txtLookup${idInfo.Key}`;

        html += '<div class="inputContainer">';

        let fullName = idInfo.Name;
        if (idInfo.Type) {
            fullName = `${idInfo.Name} ${globalize.translate(idInfo.Type)}`;
        }

        const idLabel = globalize.translate('LabelDynamicExternalId', escapeHtml(fullName));

        html += `<input is="emby-input" class="txtLookupId" data-providerkey="${idInfo.Key}" id="${id}" label="${idLabel}"/>`;

        html += '</div>';
    }

    page.querySelector('#txtLookupName').value = '';

    if (item.Type === 'Person' || item.Type === 'BoxSet') {
        page.querySelector('.fldLookupYear').classList.add('hide');
        page.querySelector('#txtLookupYear').value = '';
    } else {
        page.querySelector('.fldLookupYear').classList.remove('hide');
        page.querySelector('#txtLookupYear').value = '';
    }

    page.querySelector('.identifyProviderIds').innerHTML = html;
    page.querySelector('.formDialogHeaderTitle').innerHTML = globalize.translate('Identify');
}

async function showEditor(itemId) {
    const api = ServerConnections.getApi(currentServerId);
    let item;
    try {
        ({ data: item } = await withLoading(getLibraryApi(api).getItem({ itemId }), loading.showWhereDialogOpens));
    } catch (e) {
        toast(getReason(e));
        currentReject();
        return;
    }

    if (item.LockData) {
        toast(globalize.translate('MessageItemMetadataLocked'));
        currentReject();
        return;
    }

    currentItem = item;
    currentItemType = currentItem.Type;

    const dialogOptions = {
        size: 'small',
        removeOnClose: true,
        scrollY: false
    };

    if (layoutManager.tv) {
        dialogOptions.size = 'fullscreen';
    }

    const dlg = dialogHelper.createDialog(dialogOptions);

    dlg.classList.add('formDialog');
    dlg.classList.add('recordingDialog');

    let html = '';
    html += globalize.translateHtml(template, 'core');

    dlg.innerHTML = html;

    // Has to be assigned a z-index after the call to .open()
    dlg.addEventListener('close', onDialogClosed);

    if (layoutManager.tv) {
        scrollHelper.centerFocus.on(dlg.querySelector('.formDialogContent'), false);
    }

    if (item.Path) {
        dlg.querySelector('.fldPath').classList.remove('hide');
    } else {
        dlg.querySelector('.fldPath').classList.add('hide');
    }

    dlg.querySelector('.txtPath').innerText = item.Path || '';

    dialogHelper.open(dlg);

    dlg.querySelector('.popupIdentifyForm').addEventListener('submit', e => {
        e.preventDefault();
        searchForIdentificationResults(dlg);
        return false;
    });

    dlg.querySelector('.identifyOptionsForm').addEventListener('submit', e => {
        e.preventDefault();
        submitIdentficationResult(dlg);
        return false;
    });

    for (const button of dlg.querySelectorAll('.btnSearchAgain')) {
        button.addEventListener('click', () => {
            showStep(dlg, 'popupIdentifyForm');
            focusManager.focus(dlg.querySelector('#txtLookupName'));
        });
    }

    dlg.querySelector('.btnCancel').addEventListener('click', () => {
        dialogHelper.close(dlg);
    });

    dlg.classList.add('identifyDialog');

    void showIdentificationForm(dlg, item);
}

function onDialogClosed() {
    loading.hide();
    if (hasChanges) {
        currentResolve();
    } else {
        currentReject();
    }
}

export function show(itemId, serverId) {
    return new Promise((resolve, reject) => {
        currentResolve = resolve;
        currentReject = reject;
        currentServerId = serverId;
        hasChanges = false;

        showEditor(itemId);
    });
}

export default {
    show: show
};
