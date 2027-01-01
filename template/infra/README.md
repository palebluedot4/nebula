# Infrastructure

One Terraform root module. It manages nothing yet: `terraform_data` is part of
Terraform, so the sample needs no provider, no account and no network.

`make check` formats, validates and tests it, with an environment that holds no
credentials.

## With the first real provider

1. Pin it to an exact version in `terraform.tf`.
2. Record its digests for every platform, and commit the lock file:

   ```sh
   bin/terraform -chdir=infra providers lock -platform=darwin_arm64 -platform=linux_amd64 -platform=linux_arm64
   ```

3. Run `make setup`, also after you add a module. It installs the providers that the
   lock file names, and the modules, and so does CI.
4. Start each test file with a `mock_provider` block. A test without one creates
   real infrastructure.
5. Let the agent run `make check`. On macOS its sandbox stops a provider from
   opening a Unix socket. Allow one short directory under
   `sandbox.network.allowUnixSockets` in `.claude/settings.json`, and have
   `project.mk` add `PLUGIN_UNIX_SOCKET_DIR=<directory>` to `TF_ENV`. If that
   does not work, only CI and a person can run the check.
6. Keep the account's credentials off this machine, or let a person log in for one
   command. The check that runs when Claude stops is outside the sandbox.

Before the first deployment, decide where the state is kept, and let CI apply a
plan that a person has approved.
