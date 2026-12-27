
import ArrowDropDown from '@mui/icons-material/ArrowDropDown';
import EditOutlined from '@mui/icons-material/EditOutlined';
import Button from '@mui/material/Button/Button';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu/Menu';
import MenuItem from '@mui/material/MenuItem/MenuItem';
import Typography from '@mui/material/Typography';
import React, { FC, useCallback, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';

import { LibraryRoutes } from 'apps/modern/features/libraries/constants/libraryRoutes';
import { VIEW_PARAMS } from 'apps/modern/features/libraries/utils/address';
import { useApi } from 'hooks/useApi';
import useCurrentTab from 'hooks/useCurrentTab';
import globalize from 'lib/globalize';

const LIBRARY_VIEW_MENU_ID = 'library-view-menu';

const LibraryViewMenu: FC = () => {
    const location = useLocation();
    const [ searchParams, setSearchParams ] = useSearchParams();
    const { activeTab } = useCurrentTab();
    const { user } = useApi();
    const libraryId = searchParams.get('topParentId');

    const [ menuAnchorEl, setMenuAnchorEl ] = useState<null | HTMLElement>(null);
    const isMenuOpen = Boolean(menuAnchorEl);

    const onMenuButtonClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
        setMenuAnchorEl(event.currentTarget);
    }, []);

    const onMenuClose = useCallback(() => {
        setMenuAnchorEl(null);
    }, []);

    const currentRoute = LibraryRoutes.find(({ path }) => path === location.pathname);
    const currentTab = currentRoute?.views.find(({ index }) => index === activeTab);

    if (!currentTab) return null;

    return (
        <>
            <Button
                variant='text'
                size='large'
                color='inherit'
                endIcon={<ArrowDropDown />}
                aria-controls={LIBRARY_VIEW_MENU_ID}
                aria-haspopup='true'
                onClick={onMenuButtonClick}
            >
                <Typography variant='h2' component='span'>
                    {globalize.translate(currentTab.label)}
                </Typography>
            </Button>

            <Menu
                anchorEl={menuAnchorEl}
                id={LIBRARY_VIEW_MENU_ID}
                keepMounted
                open={isMenuOpen}
                onClose={onMenuClose}
            >
                {currentRoute?.views.map(tab => (
                    <MenuItem
                        key={tab.view}
                        onClick={() => {
                            // Another tab has a sort order and filters of its own
                            for (const param of VIEW_PARAMS) searchParams.delete(param);
                            searchParams.set('tab', `${tab.index}`);
                            setSearchParams(searchParams);
                            onMenuClose();
                        }}
                        selected={tab.index === currentTab.index}
                    >
                        {globalize.translate(tab.label)}
                    </MenuItem>
                ))}
                {user?.Policy?.IsAdministrator && [
                    <Divider key='divider' />,
                    <MenuItem
                        key='metadata'
                        component={Link}
                        to={libraryId ? `/metadata?id=${libraryId}` : '/metadata'}
                        onClick={onMenuClose}
                    >
                        <ListItemIcon><EditOutlined fontSize='small' /></ListItemIcon>
                        {globalize.translate('ManageMetadata')}
                    </MenuItem>
                ]}
            </Menu>
        </>
    );
};

export default LibraryViewMenu;
