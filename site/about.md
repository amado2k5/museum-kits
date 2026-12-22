# What is proven, and what is new

All of this comes from [islam.museum](https://islam.museum), a free digital museum that runs as a static site and was built largely by AI agents. That is where the ideas were worked out. The kits are not copies of the museum's code: they were rewritten so that they fit other projects. So each has two honest answers.

| Kit | What stands behind it | What has been checked here | Not checked yet |
|---|---|---|---|
| [Scroll scenes](../packages/scroll-scenes/README.md) | The original intros run live on islam.museum | Chromium, Firefox and WebKit: wheel, keys, phone and desktop sizes, right to left, reduced motion, no JavaScript | Real phones, screen readers with real users |
| [Ask](../packages/ask/README.md) *(experimental)* | The original runs at [ask.islam.museum](https://ask.islam.museum) | A benchmark on 85 questions against three other tools, with the results that do not flatter it | A large public site |
| [Graph site](../starters/graph-site/README.md) | The same shape carries the museum, with its own larger build | Its checks, links and escaping | Thousands of records |
| [Agent playbook](../playbook/README.md) | Rules used while the museum was built | The scripts have tests; they are new versions | Whether it beats other ways of working: we have not measured that |
| [Agent bridge](../agent-bridge/README.md) | An earlier form joined the museum's machines and rented GPUs | Linux, macOS and Windows, with Python 3.9 and 3.13; setting up a box, on a plain Linux machine | A real rented GPU machine |
| [Publish from a tag](../starters/release/README.md) | Cut down from the release job of [Cookwala](https://cookwala.ai) | That the files are valid | These shortened files have not published a package yet |
| [Toolbox](../toolbox/README.md) | Earlier forms filmed the museum's walkthroughs, carried its translations and guard its file names | Tests for all three; the film on this site was made with it | The translator with Word or Google; it was tested with a stand-in |

## Built with AI

These kits, their tests and these pages were written with AI coding agents, under the direction of the museum's founder. Read the code before you rely on it. That is easy: nearly every piece is one short file.

## Licence

Code and text in the kits are [MIT](../LICENSE). The museum's own texts, pictures and records are not part of this repository and keep [their own licences](https://github.com/amado2k5/islam-museum).

## Say what is wrong

Open an [issue](https://github.com/amado2k5/museum-kits/issues). A page that promises more than the code does is a bug too.
