# museum-kits

Open source developer kits taken out of [islam.museum](https://islam.museum), a free digital museum that runs as a static site and was built largely by AI agents. Take one piece; none needs the others.

![The voyage scene: a boat sails from a harbour through a storm to a lit town](docs/media/voyage.gif)

| Kit | What it is for | Start |
|---|---|---|
| [**Scroll scenes**](packages/scroll-scenes) | Illustrated scroll intros drawn in code, to copy and own | `npx github:amado2k5/museum-kits scenes add skyline` |
| [**Agent playbook**](playbook) | Several coding agents on one repository, without losing control of what lands | `/plugin marketplace add amado2k5/museum-kits` |
| [**Agent bridge**](agent-bridge) | Messages, files and work between agents on different machines, rented GPUs included | one Python file |
| [**Graph site**](starters/graph-site) | A site of linked records from plain text files, with an API | `npx github:amado2k5/museum-kits site new my-site` |
| [**Publish everywhere**](starters/release) | Release to npm, PyPI or a container registry from a git tag | `npx github:amado2k5/museum-kits release add npm` |
| [**Toolbox**](toolbox) | Film a web page, translate many documents, check file names | single files |

Coming next: an *experimental* kit that answers questions about your own static site with passages and links, with no model and no key. See the original on [ask.islam.museum](https://ask.islam.museum).

## Contributing

Small, focused changes are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). The code is [MIT](LICENSE). The museum's own texts, pictures and records are not part of this repository and keep [their own licences](https://github.com/amado2k5/islam-museum).
