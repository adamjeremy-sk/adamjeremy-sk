# Adam Jeremy

Independent developer in Saskatoon, writing free software for Linux and Android.

I build software for the satisfaction of building it, and I tend to choose projects where privacy and local control belong to the design from the beginning rather than arriving as an afterthought. Everything I publish is released under the GNU General Public License, because people should be able to examine, verify and modify the software they depend on every day.

## What I'm working on

- [Vermilion Editor](https://github.com/adamjeremy-sk/Vermilion-Editor) is a native text and source-code editor for Linux, written in C++17 directly on GTK 4, with no Electron, no telemetry and no account. The light editor starts in about 0.2 seconds, recovers your work after a crash and compares a document with its file on disk, while the IDE now under construction adds encrypted projects, a debugger, and an Agent tab that can work with a local llama.cpp server. More at [vermilioneditor.org](https://www.vermilioneditor.org/).

- [WeatherAPP Libre](https://github.com/adamjeremy-sk/WeatherAPP) is an Android planner for photographers, anglers, hunters and stargazers, combining five forecast models with natural-light and sky-almanac pages and with official alerts from Environment Canada and MeteoAlarm. It never asks for your location, and it is in public beta on [Google Play](https://play.google.com/store/apps/details?id=com.weatherapp.libre), with its home at [weatherapplibre.ca](https://www.weatherapplibre.ca/).

- [pcmon](https://github.com/adamjeremy-sk/pcmon) is a small GTK 4 window, written in C, that shows processor and graphics card load, temperatures, fans, memory and swap on any Linux PC, and can read swapped-out pages back into RAM. Its sensor code is planned to join the model monitor of Vermilion, which will show the machine alongside the llama.cpp servers that run on it.

- [tranes](https://github.com/adamjeremy-sk/tranes) is an NES emulator in Fortran that aims to match a real NTSC console cycle by cycle. It is still in the planning stage, so the repository holds the design and the roadmap but no code to build or run.

- [Gate Protocol](https://github.com/adamjeremy-sk/gate-protocol) is the method behind most of the above: software built in small steps, with one person in charge and two AI roles, where Claude plans each step and audits the result, and either a local model or a Claude subagent writes the code. Every step ends with evidence and a verdict before the next begins, and the final verification is always my own build on my own machine.

## How I work

Each project keeps its plan, its decisions and its tests in the public repository, and the releases of Vermilion Editor carry signed checksums together with GitHub's attestation of the workflow that built them, so that a download can be verified independently. I write documentation to a readability rule and check it for wording that sounds machine-made, because a page that nobody can follow does not help the person who needs it.

Bug reports, questions and ideas are welcome as issues on any of the projects.

## Elsewhere

- Website: [adamjeremy-sk.ca](https://adamjeremy-sk.ca/)
- Support the work: [Ko-fi](https://ko-fi.com/adamjeremy)
- Contact: [the form on my website](https://adamjeremy-sk.ca/contact.html)
