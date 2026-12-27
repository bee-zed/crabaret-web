const fs = require('fs');
const path = require('path');

/** The folder of the npm package that a file belongs to: the innermost one, as packages can bring others along */
const getPackageFolder = file => {
    const found = /^(.*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+)[\\/]/.exec(file);
    return found?.[1];
};

const isLicence = name => /^(un)?licen[sc]e|^copy(ing|right)|^notice/i.test(name) && !/\.(js|ts|json)$/i.test(name);

const describe = ({ license, licenses }) => (
    license?.type || license || licenses?.map?.(l => l.type || l).join(' OR ') || licenses?.type || ''
);

const getUrl = ({ repository, homepage }) => (
    (repository?.url || repository || homepage || '')
        .replace(/^git\+|\.git$/g, '')
        .replace(/^(github:)?([\w.-]+\/[\w.-]+)$/, 'https://github.com/$2')
);

/**
 * Writes licences.txt: every npm package that has something in the finished web app, with its licence, as they ask.
 * It goes by the files that were really built in, so that tools used only for building are not in the list.
 */
class LicencesPlugin {
    /** `copied`: files that are copied from node_modules instead of being built in */
    constructor({ copied, intro }) {
        this.copied = copied;
        this.intro = intro;
    }

    collect(compilation, folders) {
        const add = file => {
            const folder = typeof file === 'string' && getPackageFolder(file);
            if (folder) folders.add(folder);
        };
        const visit = module => {
            add(module.resource);
            // Styles and fonts that other styles bring in
            if (/\.s?css$/.test((module.resource || '').split('?')[0])) module.buildInfo?.fileDependencies?.forEach?.(add);
            // Several files put together as one
            for (const inner of module.modules || []) visit(inner);
        };
        for (const module of compilation.modules) visit(module);
        // Workers are built apart
        for (const child of compilation.children) this.collect(child, folders);
    }

    write(folders) {
        const parts = new Map();
        const texts = new Map();
        const without = [];

        for (const folder of folders) {
            const json = JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8'));
            const name = `${json.name} ${json.version}`;
            if (parts.has(name)) continue;
            parts.set(name, `${name}: ${describe(json) || 'see below'}, ${getUrl(json)}`);

            // Also beside the files that are copied: these can contain programs of others
            const places = [ folder, ...this.copied.filter(file => getPackageFolder(file) === folder).map(file => path.dirname(file)) ];
            const files = [ ...new Set(places) ].flatMap(place => fs.readdirSync(place).filter(isLicence).map(file => path.join(place, file)));
            if (!files.length) without.push(name);
            for (const file of files) {
                const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trim();
                texts.set(text, [ ...(texts.get(text) || []), json.name ]);
            }
        }

        const line = '='.repeat(80);
        return {
            without,
            text: [
                this.intro,
                '',
                ...[ ...parts.values() ].sort((a, b) => a.localeCompare(b, 'en')),
                ...(without.length ? [ '', `These bring no text of their own, only the name of the licence: ${without.sort().join(', ')}` ] : []),
                ...[ ...texts ].map(([ text, names ]) => `\n${line}\n${[ ...new Set(names) ].sort().join(', ')}\n${line}\n${text}`)
            ].join('\n') + '\n'
        };
    }

    apply(compiler) {
        const { Compilation, sources } = compiler.webpack;
        compiler.hooks.thisCompilation.tap('LicencesPlugin', compilation => {
            compilation.hooks.processAssets.tap({ name: 'LicencesPlugin', stage: Compilation.PROCESS_ASSETS_STAGE_REPORT }, () => {
                const folders = new Set(this.copied.map(getPackageFolder));
                this.collect(compilation, folders);
                const { text } = this.write(folders);
                compilation.emitAsset('licences.txt', new sources.RawSource(text));
            });
        });
    }
}

module.exports = LicencesPlugin;
