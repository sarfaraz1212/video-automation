# Video Automation

A platform that turns a source (a historical brief, a book, an idea about space, or a picture) into an animated film, rendered locally and published from an admin panel.

## Language

**Workspace**:
A self-contained content area of the panel with its own library, projects, prompts, pipeline and render history. Four exist: Sikh History, Book Animation, Space Videos and Oddly Satisfying.
_Avoid_: Mode, tenant, section

**Book**:
An uploaded PDF and the structured record extracted from it. The Book Animation workspace's top-level project.
_Avoid_: Document, upload

**Chapter**:
One extracted, ordered division of a Book (including introductory sections and appendices) with its title, page range and full text.
_Avoid_: Section, law (a "Law" is just one book's name for a chapter)

**Chapter video**:
A film generated from one Chapter. Regenerating makes a new version; earlier versions are kept.
_Avoid_: Output, export

**Style clip**:
A roughly 20-second prototype film that shows one visual style on a short sample narration. It is not a summary of any Chapter.
_Avoid_: Sample, demo

**Take**:
The whole narration audio of one film, in a single voice, with its segments in order. A silent Space film has a silent Take.
_Avoid_: Voiceover file, audio clip

**Render job**:
One request, queued in the global render queue, to run the final render of a film. Only one Render job runs at a time across all Workspaces.
_Avoid_: Render task, build

**Render queue**:
The single, Workspace-independent ordered list of Render jobs.
_Avoid_: Job queue

**Scene**:
One timed visual unit of a film with a stable identity that survives reordering, insertion and deletion; narration and user instructions attach to a Scene by that identity, never by position. In a Space film it is one place and one continuous camera move, holding 1 to 3 Sentences.
_Avoid_: Shot, slide

**Film plan**:
The written plan of one Space film (`plan.json`): its Scenes, Sentences, Beats, Bodies, facts and open questions. The user approves it before anything is made.
_Avoid_: Script, build plan (the document the pipeline was built from)

**Sentence**:
One spoken, or in a silent film shown, sentence of a Space film. The Take numbers them through the whole film.
_Avoid_: Line, segment

**Beat**:
What visibly changes in 3D while one Sentence is spoken. Every Sentence has one.
_Avoid_: Action, animation

**Body**:
A named 3D object of a Space film: a planet, a star, a probe.
_Avoid_: Asset, model (a "model" is one kind of Body, loaded from a file)

**Test card**:
A 6-second two-Scene Space film made from fixture files, used to prove the machinery.
_Avoid_: Sample, Style clip
