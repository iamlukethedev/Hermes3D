# Department views

The office can display a named subset of agents on the current gateway.
The selector initially shows **All agents**. Choose **Manage**, enter a view
name and select **Add**. Check the agents to include. A view can be renamed or
deleted in the same panel. An agent may appear in more than one view.

Views and the selected view are saved in browser local storage, separately
for each gateway endpoint. If storage is unavailable, the selector works for
the current session. Agents that are temporarily unavailable remain assigned
and reappear when the gateway reports them again.

The selector filters the 2D and 3D office scene. Gateway data, sessions,
and the HQ sidebar remain shared. Views are a presentation preference and
do not enforce access control or create separate runtime instances.

## Optional Hermes department bridge

The direct Hermes Agent runtime can receive department definitions from the
optional `hermes3d-department-bridge` backend plugin. The plugin publishes
profile names to the local Hermes event bus every 30 seconds. Hermes3D maps
only profiles present in the current roster. No agent, session, permission,
or backend configuration is modified by the office.

Copy `plugins/hermes3d-department-bridge` into the Hermes backend's
`~/.hermes/plugins/` directory and enable it with
`hermes plugins enable hermes3d-department-bridge`. Set
`HERMES3D_OFFICE_TOKEN` in the backend environment to the token used by its
local dashboard event bus. Keep the token out of source control. Restart the
backend to load the plugin. The plugin requires the Python `websockets` package.

Configure the plugin in the backend's `config.yaml`:

```yaml
plugins:
  entries:
    hermes3d-department-bridge:
      settings:
        port: 9119
        channel: hermes3d
        departments:
          - id: research
            name: Research
            profiles: [researcher, reviewer]
          - id: operations
            name: Operations
            profiles: [operator]
```

In the office, open **Manage** and enable **Sync views from Hermes plugin**.
The next snapshot updates the managed views. Disable sync to remove those
views from local preferences. Locally created views are preserved. Backend
views are read-only in the office; edit their definitions in the backend
configuration and restart the plugin. A disconnected backend leaves the last
received snapshot in place until sync is disabled or a new snapshot arrives.

This is an optional local event-bus integration for the direct Hermes Agent
adapter. Other gateway types continue to support local views. Membership
frames are presentation data and must not be used for authorization.

