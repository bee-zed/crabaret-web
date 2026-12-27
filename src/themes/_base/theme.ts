import type { ColorSystemOptions, ThemeOptions } from '@mui/material/styles';
import type {} from '@mui/material/themeCssVarsAugmentation';

const LIST_ICON_WIDTH = 36;

/** The default "Dark" color scheme. */
export const DEFAULT_COLOR_SCHEME: ColorSystemOptions = {
    palette: {
        mode: 'dark',
        primary: {
            main: '#00a4dc'
        },
        secondary: {
            main: '#00a4dc'
        },
        background: {
            default: '#101010',
            paper: '#202020'
        },
        action: {
            selectedOpacity: 0.2
        },
        starIcon: {
            main: '#f2b01e' // Yellow color
        },
        error: {
            main: '#c62828' // Red color
        },
        AppBar: {
            defaultBg: '#202020'
        }
    }
};

/** The default customizations to the default MUI theme. */
export const DEFAULT_THEME_OPTIONS: ThemeOptions = {
    shape: {
        borderRadius: 10
    },
    typography: {
        fontFamily: 'var(--ui-font, "Noto Sans", sans-serif)',
        button: {
            textTransform: 'none',
            fontWeight: 600,
            letterSpacing: 0
        },
        h1: {
            fontSize: '1.8rem'
        },
        h2: {
            fontSize: '1.5rem'
        },
        h3: {
            fontSize: '1.17rem'
        }
    },
    components: {
        MuiAlert: {
            styleOverrides: {
                message: {
                    // NOTE: This seems like a bug. Block content does not fill the container width.
                    flexGrow: 1
                }
            }
        },
        MuiAppBar: {
            styleOverrides: {
                colorTransparent: ({ theme }) => ({
                    color: theme.vars.palette.text.primary
                })
            }
        },
        MuiButton: {
            defaultProps: {
                variant: 'contained',
                disableElevation: true
            },
            styleOverrides: {
                root: {
                    borderRadius: 999,
                    paddingInline: '1.1em',
                    transition: 'background-color var(--ui-dur-2) var(--ui-ease-out), transform var(--ui-dur-1) var(--ui-ease-out), box-shadow var(--ui-dur-2) var(--ui-ease-out)',
                    '&:active': {
                        transform: 'scale(0.97)'
                    },
                    '&.Mui-focusVisible': {
                        boxShadow: 'var(--ui-focus, 0 0 0 2px currentColor)'
                    }
                }
            },
            variants: [
                {
                    props: {
                        size: 'large'
                    },
                    style: {
                        fontSize: '1rem',
                        fontWeight: 'bold'
                    }
                }
            ]
        },
        MuiIconButton: {
            styleOverrides: {
                root: {
                    transition: 'background-color var(--ui-dur-2) var(--ui-ease-out), transform var(--ui-dur-1) var(--ui-ease-out)',
                    '&:active': {
                        transform: 'scale(0.92)'
                    },
                    '&.Mui-focusVisible': {
                        boxShadow: 'var(--ui-focus, 0 0 0 2px currentColor)'
                    }
                }
            }
        },
        MuiPopover: {
            styleOverrides: {
                paper: {
                    background: 'var(--ui-glass-strong, var(--jf-palette-background-paper))',
                    backdropFilter: 'blur(var(--ui-blur-strong)) saturate(var(--ui-saturate))',
                    boxShadow: 'var(--ui-shadow-float, 0 8px 24px rgba(0, 0, 0, 0.4)), inset 0 1px 0 0 var(--ui-glass-rim, transparent), inset 0 0 0 1px var(--ui-glass-line, transparent)',
                    borderRadius: 14,
                    backgroundImage: 'none'
                }
            }
        },
        MuiMenu: {
            styleOverrides: {
                list: {
                    padding: 6
                }
            }
        },
        MuiMenuItem: {
            styleOverrides: {
                root: {
                    borderRadius: 8,
                    minHeight: 40
                }
            }
        },
        MuiTooltip: {
            defaultProps: {
                enterDelay: 400
            },
            styleOverrides: {
                tooltip: {
                    background: 'rgba(20, 22, 26, 0.92)',
                    backdropFilter: 'blur(12px)',
                    color: '#fff',
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    borderRadius: 8,
                    padding: '6px 10px'
                }
            }
        },
        MuiDialog: {
            styleOverrides: {
                paper: {
                    borderRadius: 20,
                    backgroundImage: 'none',
                    boxShadow: 'var(--ui-shadow-float, 0 8px 24px rgba(0, 0, 0, 0.4)), inset 0 1px 0 0 var(--ui-glass-rim, transparent)'
                }
            }
        },
        MuiFilledInput: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                    boxShadow: 'inset 0 0 0 1px var(--ui-control-line, rgba(127, 127, 127, 0.6))',
                    '&::before, &::after': {
                        display: 'none'
                    },
                    '&.Mui-focused': {
                        boxShadow: 'inset 0 0 0 2px var(--ui-accent, currentColor)'
                    }
                }
            }
        },
        MuiFormControl: {
            defaultProps: {
                variant: 'filled'
            }
        },
        MuiFormHelperText: {
            styleOverrides: {
                root: {
                    fontSize: '1rem'
                }
            }
        },
        MuiTextField: {
            defaultProps: {
                variant: 'filled'
            }
        },
        MuiListItemIcon: {
            styleOverrides: {
                root: {
                    minWidth: LIST_ICON_WIDTH
                }
            }
        },
        MuiListSubheader: {
            styleOverrides: {
                root: {
                    // NOTE: Added for drawer subheaders, but maybe it won't work in other cases?
                    backgroundColor: 'inherit',
                    position: 'initial'
                }
            }
        },
        MuiListItemText: {
            styleOverrides: {
                inset: {
                    paddingLeft: LIST_ICON_WIDTH
                }
            }
        }
    }
};
