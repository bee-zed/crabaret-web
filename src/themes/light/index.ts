import type { ColorSystemOptions } from '@mui/material/styles';
import merge from 'lodash-es/merge';

import { DEFAULT_COLOR_SCHEME } from '../_base/theme';

/** The "Light" color scheme. */
const theme = merge<ColorSystemOptions, ColorSystemOptions, ColorSystemOptions>(
    {},
    DEFAULT_COLOR_SCHEME,
    {
        palette: {
            mode: 'light',
            primary: {
                main: '#0077b6'
            },
            secondary: {
                main: '#0077b6'
            },
            background: {
                default: '#f7f8fa',
                paper: '#ffffff'
            },
            text: {
                primary: '#101216',
                secondary: '#4b515c'
            },
            action: {
                focus: '#bbb',
                hover: '#ddd'
            },
            Alert: {
                infoFilledBg: '#fff3a5',
                infoFilledColor: '#000'
            },
            AppBar: {
                defaultBg: '#ffffff'
            },
            Button: {
                inheritContainedBg: '#d8d8d8',
                inheritContainedHoverBg: '#ccc'
            }
        }
    }
);

export default theme;
