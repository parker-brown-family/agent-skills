"""brief-wall's rolodex: which wallpaper comes next, how it is recorded as used, how it is
fetched, and how the cache stays under its cap. A local git repository stands in for GitHub, so
nothing here needs the network or vips.

    python3 -m unittest discover -s decision-brief/tests -p 'test_brief_wall.py'
"""
import contextlib, importlib.machinery, importlib.util, io, os, subprocess, sys, tempfile, unittest
from unittest import mock
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPT = HERE.parent / 'scripts' / 'brief-wall'
loader = importlib.machinery.SourceFileLoader('brief_wall', str(SCRIPT))
spec = importlib.util.spec_from_loader('brief_wall', loader)
bw = importlib.util.module_from_spec(spec)
loader.exec_module(bw)

COLORS = 'mode = "dark"\nbackground = "#101014"\nforeground = "#e0e0e0"\naccent = "#e0a040"\n'


def sh(*args, cwd):
    subprocess.run(args, cwd=cwd, check=True, capture_output=True)


def make_repo(root, sub='', wallpapers=('one.png', 'two words.png', 'three.jpg')):
    """A theme repository, served over file:// with partial clone allowed, as GitHub does."""
    repo = Path(root) / 'origin'
    base = repo / sub if sub else repo
    (base / 'backgrounds').mkdir(parents=True)
    (base / 'colors.toml').write_text(COLORS)
    for w in wallpapers:
        (base / 'backgrounds' / w).write_bytes(os.urandom(2048))
    (base / 'backgrounds' / 'README.md').write_text('not a wallpaper')
    sh('git', 'init', '-q', cwd=repo)
    sh('git', 'config', 'uploadpack.allowFilter', 'true', cwd=repo)
    sh('git', 'config', 'uploadpack.allowAnySHA1InWant', 'true', cwd=repo)
    sh('git', 'add', '.', cwd=repo)
    sh('git', '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'theme', cwd=repo)
    return 'file://' + str(repo)


def entry(theme, url, name, root=''):
    return {'theme': theme, 'url': url, 'path': f'{root}backgrounds/{name}', 'key': f'{theme}/{name}'}


class RolodexTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        for name, value in {'CACHE': str(self.root / 'cache'), 'STATE': str(self.root / 'state' / 'used.txt'),
                            'ROLODEX': str(self.root / 'rolodex.txt'), 'THEME_ROOTS': []}.items():
            patch = mock.patch.object(bw, name, value)
            patch.start()
            self.addCleanup(patch.stop)
        self.addCleanup(self.tmp.cleanup)

    def build(self, *args):
        """What brief-wall picks when run with these arguments. No vips: the picture is not encoded."""
        with mock.patch.object(sys, 'argv', ['brief-wall', *args]), \
                mock.patch.object(bw, 'encode', return_value=(b'x', 40.0, 30.0)), \
                contextlib.redirect_stdout(io.StringIO()) as out, contextlib.redirect_stderr(io.StringIO()) as err:
            bw.main()
        self.err = err.getvalue()
        return out.getvalue()

    def picked(self, *args):
        return self.build(*args).split(' · ')[2].split('"')[0]

    def write(self, *lines):
        Path(bw.ROLODEX).write_text('\n'.join(lines) + '\n')

    def test_a_line_is_one_wallpaper_and_a_hash_takes_it_out(self):
        self.write('# header', 'giants  dhh/omarchy-giants-theme  backgrounds/a.png   # a note',
                   '# nord   x/y  backgrounds/n.png', 'mono    https://example.org/x.git  themes/mono/backgrounds/two words#1.png')
        giants, mono = bw.rolodex()
        self.assertEqual(giants, {'theme': 'giants', 'url': 'https://github.com/dhh/omarchy-giants-theme.git',
                                  'path': 'backgrounds/a.png', 'key': 'giants/a.png'})
        self.assertEqual(mono['path'], 'themes/mono/backgrounds/two words#1.png')
        self.assertIsNone(bw.rolodex(str(self.root / 'absent.txt')))  # no file: no rolodex, not an empty one
        self.write('giants  dhh/omarchy-giants-theme')
        with self.assertRaises(SystemExit):
            bw.rolodex()

    def test_every_wallpaper_is_used_once_before_any_is_used_twice(self):
        url = make_repo(self.root)
        self.write(f'mono {url} backgrounds/three.jpg', f'mono {url} backgrounds/one.png', f'mono {url} backgrounds/two words.png')
        lap = ['three.jpg', 'one.png', 'two words.png']
        self.assertEqual([self.picked() for _ in range(7)], lap + lap + lap[:1])

    def test_a_line_added_later_comes_up_before_anything_is_used_again(self):
        url = make_repo(self.root)
        self.write(f'mono {url} backgrounds/one.png')
        self.assertEqual([self.picked(), self.picked()], ['one.png', 'one.png'])
        self.write(f'mono {url} backgrounds/one.png', f'mono {url} backgrounds/three.jpg')
        self.assertEqual([self.picked(), self.picked()], ['three.jpg', 'one.png'])

    def test_looking_and_seeded_picks_use_nothing_up(self):
        url = make_repo(self.root)
        self.write(f'mono {url} backgrounds/one.png', f'mono {url} backgrounds/three.jpg')
        self.build('--json')
        self.assertIn('next > not used', self.build('--list'))
        self.assertEqual(len({self.picked('--seed', '7') for _ in range(4)}), 1)
        self.assertEqual(bw.read_used(), {})
        self.assertEqual(self.picked(), 'one.png')

    def test_naming_a_theme_takes_its_next_wallpaper_and_records_it(self):
        url = make_repo(self.root)
        self.write(f'a {url} backgrounds/one.png', f'b {url} backgrounds/three.jpg', f'b {url} backgrounds/one.png')
        self.assertEqual([self.picked('--theme', 'b'), self.picked('--theme', 'b')], ['three.jpg', 'one.png'])
        self.assertEqual(list(bw.read_used()), ['b/three.jpg', 'b/one.png'])
        self.build()
        self.assertEqual(list(bw.read_used())[-1], 'a/one.png')

    def test_a_line_out_of_reach_is_passed_over_and_stays_unused(self):
        url = make_repo(self.root)
        self.write('gone file:///nowhere/at/all backgrounds/x.png', f'mono {url} backgrounds/renamed.png', f'mono {url} backgrounds/one.png')
        self.assertEqual([self.picked(), self.picked()], ['one.png', 'one.png'])
        self.assertIn('gone/x.png: could not fetch it', self.err)
        self.assertIn('mono/renamed.png: could not fetch it', self.err)
        self.assertEqual(list(bw.read_used()), ['mono/one.png'])

    def test_builds_running_at_once_never_take_the_same_line(self):
        url = make_repo(self.root)
        names = ['one.png', 'two words.png', 'three.jpg']
        self.write(*(f'{t} {url} backgrounds/{n}' for t in 'ab' for n in names))
        code = ("import importlib.machinery,importlib.util,sys\n"
                "l=importlib.machinery.SourceFileLoader('bw',sys.argv[1]);s=importlib.util.spec_from_loader('bw',l)\n"
                "bw=importlib.util.module_from_spec(s);l.exec_module(bw);bw.encode=lambda *a:(b'x',40.0,30.0)\n"
                "sys.argv=['brief-wall'];bw.main()")
        env = {**os.environ, 'BRIEF_WALL_STATE': bw.STATE, 'BRIEF_WALL_CACHE': bw.CACHE, 'BRIEF_WALL_ROLODEX': bw.ROLODEX}
        runs = [subprocess.Popen([sys.executable, '-c', code, str(SCRIPT)], env=env, stdout=subprocess.PIPE, text=True) for _ in range(6)]
        labels = [r.communicate()[0].split('--wall-label: "')[1].split('"')[0] for r in runs]
        self.assertEqual(len(set(labels)), 6, labels)

    def test_a_record_that_cannot_be_written_still_gives_a_wallpaper(self):
        url = make_repo(self.root)
        self.write(f'mono {url} backgrounds/one.png')
        (self.root / 'state').write_text('a file where the folder should be')
        self.assertEqual(self.picked(), 'one.png')
        self.assertIn('cannot keep the record', self.err)

    def test_a_fetch_brings_the_colours_and_one_wallpaper_only(self):
        url = make_repo(self.root, sub='themes/mono')
        bw.fetch(entry('mono', url, 'two words.png', 'themes/mono/'))
        d = Path(bw.CACHE) / 'mono'
        self.assertEqual((d / 'colors.toml').read_text(), COLORS)
        self.assertEqual([p.name for p in (d / 'backgrounds').iterdir()], ['two words.png'])

    def test_offline_only_wallpapers_already_here_are_considered(self):
        url = make_repo(self.root)
        here = entry('mono', url, 'one.png')
        bw.fetch(here)
        down = bw.Unavailable('could not resolve host', offline=True)
        real, asked = bw.fetch, []
        def fetch(e):
            asked.append(e['key'])
            if e is not here:
                raise down
            return real(e)
        with mock.patch.object(bw, 'fetch', fetch):
            got, _, _ = bw.draw([entry('x', url, 'a.png'), entry('y', url, 'b.png'), here], warn=lambda m: None)
        self.assertIs(got, here)
        self.assertEqual(asked, ['x/a.png', 'mono/one.png'])  # y was never waited for

    def test_the_cache_drops_the_wallpaper_used_longest_ago_and_never_the_one_in_hand(self):
        d = Path(bw.CACHE) / 'mono'
        (d / 'backgrounds').mkdir(parents=True)
        (d / 'colors.toml').write_text(COLORS)
        files = []
        for i in range(4):
            p = d / 'backgrounds' / f'{i}.png'
            p.write_bytes(b'x' * 400_000)
            os.utime(p, (1000 + i, 1000 + i))
            files.append(p)
        os.utime(files[0], (9999, 9999))
        total = bw.prune(str(files[1]), cap_mb=1.0)
        self.assertLessEqual(total, 1_000_000 + 400_000)
        self.assertTrue(files[1].exists())   # the one being used, though not the newest
        self.assertTrue(files[0].exists())   # used most recently
        self.assertFalse(files[2].exists())  # the oldest the cap could spare

    def test_the_shipped_rolodex_is_a_spread_out_list_of_at_most_four_wallpapers_a_theme(self):
        entries = bw.rolodex(str(HERE.parent / 'theme-rolodex.txt'))
        keys = [e['key'] for e in entries]
        self.assertEqual(len(keys), len(set(keys)))
        self.assertGreater(len(keys), 20)
        where = {}
        for i, e in enumerate(entries):
            self.assertTrue(e['url'].startswith(('https://', 'git@')) and e['path'].lower().endswith(bw.IMAGE_EXT), e)
            where.setdefault(e['theme'], []).append(i)
        for theme, at in where.items():
            self.assertLessEqual(len(at), 4, theme)
            gaps = [(b - a) % len(entries) for a, b in zip(at, at[1:] + at[:1])] if len(at) > 1 else [99]
            self.assertGreater(min(gaps), 5, theme)  # the same theme never comes up twice close together

    def test_the_block_names_the_theme_and_links_its_repository(self):
        self.assertEqual(bw.page_of('https://github.com/a/omarchy-b-theme.git'), 'https://github.com/a/omarchy-b-theme')
        self.assertEqual(bw.page_of('git@github.com:a/b.git'), '')  # nothing a browser can open
        self.assertEqual(bw.page_of(None), '')
        _, r = bw.roles_for({'background': '#101014', 'foreground': '#e0e0e0'})
        pick = {'theme': 'b', 'mode': 'dark', 'image': '/x/one.png', 'source': 'https://github.com/a/b'}
        block = bw.css_block(pick, r, .8, '#aaaaaa', 'QUJD', {}, [])
        self.assertIn('--wall-label: "wallpaper · b · one.png";', block)
        self.assertIn('--wall-source: "https://github.com/a/b";', block)


if __name__ == '__main__':
    unittest.main()
