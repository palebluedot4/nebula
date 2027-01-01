---
name: name-project
description: Finds a name for a new project, repository, tool or package, and writes the README sentence that explains it. Use whenever the user asks what to call one, wants to rename one, or asks whether a name they have in mind fits. Not for names inside code, such as functions, variables or branches.
---

# Name a project

If the place it goes to has a naming convention, such as a company's, follow that and
stop here. Otherwise the name comes from astronomy or physics, unless the user wants
something else, and from what the project does: whoever knows what it does should
remember what it is called.

**Check that the name is free** before you recommend it, and say what you found:

- among the user's own projects: look at the neighboring directories
- where it will be published: `https://registry.npmjs.org/<name>` or
  `https://pypi.org/pypi/<name>/json` answers 404 if it is free
- on GitHub: a well-known project in the same field rules it out, and one in another
  field is worth a mention

Recommend one name and a runner-up, with the best argument against your choice. The
user decides.

**For the README,** write one or two sentences that follow the plain description of the
project: what the thing is, how the project is like it, and where the likeness ends. The
last part keeps the name from promising what the project does not do.

> Named after the Eddington limit, the rate at which radiation pressure stops matter
> from falling onto a black hole any faster. This proxy sets the same kind of ceiling
> on requests, except that nature's limit can be exceeded and this one cannot.
