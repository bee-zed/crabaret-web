import Logout from '@mui/icons-material/Logout';
import MuiButton from '@mui/material/Button';
import { getImageApi } from '@jellyfin/sdk/lib/utils/api/image-api';
import React, { FunctionComponent, useEffect, useRef, useCallback, useMemo } from 'react';
import { DomError } from 'constants/domError';
import { useSearchParams } from 'react-router-dom';

import globalize from '../../../../lib/globalize';
import { appHost } from '../../../../components/apphost';
import confirm from '../../../../components/confirm/confirm';
import toast from '../../../../components/toast/toast';
import { useApi } from 'hooks/useApi';
import { useUser } from 'hooks/api/useUser';
import loading from 'components/loading/loading';
import { queryClient } from 'utils/query/queryClient';
import UserPasswordForm from 'components/dashboard/users/UserPasswordForm';
import UserDetailsForm from 'apps/modern/features/serverSettings/components/UserDetailsForm';
import type { OwnUser } from 'types/ownUser';
import Page from 'components/Page';
import Loading from 'components/loading/LoadingComponent';
import Button from 'elements/emby-button/Button';
import type { Nullable } from '@/types/nullable';
import Dashboard from '@/utils/dashboard';
import { readFileAsBase64, shrinkPicture } from '@/utils/file';

const USER_IMAGE_PLACEHOLDER = 'assets/img/avatar.png';

const UserProfile: FunctionComponent = () => {
    const { api, user: currentUser } = useApi();
    const [ searchParams ] = useSearchParams();
    const userId = searchParams.get('userId') || undefined;
    const { data: user, isPending: isUserPending } = useUser({ userId });
    const libraryMenu = useMemo(async () => ((await import('../../../../scripts/libraryMenu')).default), []);

    const element = useRef<HTMLDivElement>(null);

    const reloadUser = useCallback(() => {
        const page = element.current;

        if (!page) {
            console.error('[userprofile] Unexpected null page reference');
            return;
        }

        if (!user?.Name || !user?.Id) {
            throw new Error('Unexpected null user name or id');
        }

        void libraryMenu.then(menu => menu.setTitle(user.Name));

        let imageUrl = USER_IMAGE_PLACEHOLDER;
        if (api) {
            imageUrl = getImageApi(api).getUserImageUrl(user) ?? USER_IMAGE_PLACEHOLDER;
        }
        const userImage = (page.querySelector('#image') as HTMLDivElement);
        userImage.style.backgroundImage = 'url(' + imageUrl + ')';

        if (!user.Policy) {
            throw new Error('Unexpected null user.Policy');
        }

        if (user.PrimaryImageTag) {
            (page.querySelector('#btnAddImage') as HTMLButtonElement).classList.add('hide');
            (page.querySelector('#btnDeleteImage') as HTMLButtonElement).classList.remove('hide');
        } else if (appHost.supports('fileinput') && (currentUser?.Policy?.IsAdministrator || user.Policy.EnableUserPreferenceAccess)) {
            (page.querySelector('#btnDeleteImage') as HTMLButtonElement).classList.add('hide');
            (page.querySelector('#btnAddImage') as HTMLButtonElement).classList.remove('hide');
        }
    }, [api, currentUser, libraryMenu, user]);

    useEffect(() => {
        const page = element.current;

        if (!page) {
            console.error('[userprofile] Unexpected null page reference');
            return;
        }

        reloadUser();

        const onFileReaderError = (error: Nullable<DOMException>) => {
            loading.hide();
            switch (error?.name) {
                case DomError.NotFound:
                    toast(globalize.translate('FileNotFound'));
                    break;
                case DomError.Abort:
                    onFileReaderAbort();
                    break;
                default:
                    toast(globalize.translate('FileReadError'));
            }
        };

        const onFileReaderAbort = () => {
            loading.hide();
            toast(globalize.translate('FileReadCancelled'));
        };

        const setFiles = (evt: Event) => {
            const userImage = (page.querySelector('#image') as HTMLDivElement);
            const target = evt.target as HTMLInputElement;
            const file = (target.files as FileList)[0];

            if (!file) {
                return false;
            }
            if (!/image.*/.exec(file.type)) {
                toast(globalize.translate('ImageUploadFailed'));
                return false;
            }

            const uploadImage = async (picture: File) => {
                const body = await readFileAsBase64(picture);
                try {
                    await getImageApi(api!).postUserImage({
                        userId,
                        // NOTE: TypeScript SDK thinks body should be a File but in reality it requires a Base64 string
                        body: body as never as File
                    }, {
                        headers: { ['Content-Type']: picture.type }
                    });

                    userImage.style.backgroundImage = `url('${URL.createObjectURL(picture)}')`;
                    void queryClient.invalidateQueries({
                        queryKey: ['User']
                    });
                } catch (err) {
                    console.error('[userprofile] failed to upload image', err);
                    toast(globalize.translate('ImageUploadFailed'));
                }
            };

            // A small copy is sent, not the photo as the camera made it
            shrinkPicture(file)
                .then(uploadImage)
                .catch(onFileReaderError)
                .finally(loading.hide);
        };

        const onDeleteImageClick = function () {
            // The account menu opens one's own profile without an id in the address
            const shownUserId = user?.Id;
            if (!shownUserId) {
                console.error('[userprofile] missing user id');
                return;
            }

            confirm(
                globalize.translate('DeleteImageConfirmation'),
                globalize.translate('DeleteImage')
            ).then(function () {
                loading.show();
                getImageApi(api!).deleteUserImage({ userId: shownUserId })
                    .then(() => {
                        void queryClient.invalidateQueries({
                            queryKey: ['User']
                        });
                    })
                    .catch(err => {
                        console.error('[userprofile] failed to delete image', err);
                        toast(globalize.translate('ImageDeleteFailed'));
                    })
                    .finally(() => {
                        loading.hide();
                    });
            }).catch(() => {
                // confirm dialog closed
            });
        };

        const addImageClick = function () {
            const uploadImage = page.querySelector('#uploadImage') as HTMLInputElement;
            uploadImage.value = '';
            uploadImage.click();
        };

        const onUploadImage = (e: Event) => {
            setFiles(e);
        };

        (page.querySelector('#btnDeleteImage') as HTMLButtonElement).addEventListener('click', onDeleteImageClick);
        (page.querySelector('#btnAddImage') as HTMLButtonElement).addEventListener('click', addImageClick);
        (page.querySelector('#uploadImage') as HTMLInputElement).addEventListener('change', onUploadImage);

        return () => {
            (page.querySelector('#btnDeleteImage') as HTMLButtonElement).removeEventListener('click', onDeleteImageClick);
            (page.querySelector('#btnAddImage') as HTMLButtonElement).removeEventListener('click', addImageClick);
            (page.querySelector('#uploadImage') as HTMLInputElement).removeEventListener('change', onUploadImage);
        };
    }, [api, reloadUser, user, userId]);

    if (isUserPending || !user) {
        return <Loading />;
    }

    return (
        <Page
            id='userProfilePage'
            title={globalize.translate('Profile')}
            className='mainAnimatedPage libraryPage userPreferencesPage userPasswordPage noSecondaryNavPage'
        >
            <div ref={element} className='padded-left padded-right padded-bottom-page'>
                <div
                    className='readOnlyContent'
                    style={{ margin: '0 auto', marginBottom: '1.8em', padding: '0 1em', display: 'flex', flexDirection: 'row', alignItems: 'center' }}
                >
                    <div
                        className='imagePlaceHolder'
                        style={{ position: 'relative', display: 'inline-block', maxWidth: 200 }}
                    >
                        <input
                            id='uploadImage'
                            type='file'
                            accept='image/*'
                            style={{ position: 'absolute', right: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
                        />
                        <div
                            id='image'
                            style={{ width: 200, height: 200, backgroundRepeat: 'no-repeat', backgroundPosition: 'center', borderRadius: '100%', backgroundSize: 'cover' }}
                        />
                    </div>
                    <div style={{ verticalAlign: 'top', margin: '1em 2em', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <h2 className='username' style={{ margin: 0, fontSize: 'xx-large' }}>
                            {user?.Name}
                        </h2>
                        <br />
                        <Button
                            type='button'
                            id='btnAddImage'
                            className='raised button-submit hide'
                            title={globalize.translate('ButtonAddImage')}
                        />
                        <Button
                            type='button'
                            id='btnDeleteImage'
                            className='raised hide'
                            title={globalize.translate('DeleteImage')}
                        />
                    </div>
                </div>
                {(user as OwnUser).Username && (
                    <UserDetailsForm key={user.Id} user={user} canEditUsername={!!currentUser?.Policy?.IsAdministrator} />
                )}
                <h2 className='userProfileHeading'>{globalize.translate('HeaderPassword')}</h2>
                <UserPasswordForm
                    user={user}
                />
                {user.Id === currentUser?.Id && (
                    <div className='userProfileHeading'>
                        <MuiButton color='inherit' variant='outlined' startIcon={<Logout />} onClick={Dashboard.logout}>
                            {globalize.translate('ButtonSignOut')}
                        </MuiButton>
                    </div>
                )}
            </div>
        </Page>

    );
};

export default UserProfile;
