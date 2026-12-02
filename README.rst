frontend-app-ora-grading
########################

|Codecov| |npm_version| |npm_downloads| |license| |semantic-release|

Purpose
*******

The ORA Staff Grading app is a frontend app for staff grading of Open Response
Assessments (ORAs). It was designed to streamline the grading process, enable
richer previews of submission content and, eventually, replace on-platform
grading workflows for ORA.

When enabled, ORAs with a staff grading step link to this app from the ORA
itself and from the instructor dashboard.

The app depends on the `lms/djangoapps/ora_staff_grader
<https://github.com/openedx/openedx-platform/tree/master/lms/djangoapps/ora_staff_grader>`_
app in ``openedx-platform``.

This is a `frontend-base <https://github.com/openedx/frontend-base>`_ app: a
library, ``@openedx/frontend-app-ora-grading``, that a frontend-base site loads
as one of its routes, rather than a standalone application with its own build.

Branches and releases
*********************

This repository follows `OEP-10 ADR 0002
<https://docs.openedx.org/projects/openedx-proposals/en/latest/processes/oep-0010/decisions/0002-frontend-stable-branches.html>`_:

- ``master`` is the unstable development branch; every conventional commit
  publishes a prerelease of ``@openedx/frontend-app-ora-grading`` to npm.
- ``stable`` carries the current stable major, published on the ``latest``
  dist-tag. Older stable lines live on ``n.x`` / ``n.m.x`` branches as needed.
- The repository no longer participates in Open edX releases by branch: the
  legacy micro-frontend and any further ``release/RELEASENAME`` branches for it
  live on the ``legacy-mfe`` branch.

Getting Started
***************

Prerequisites
=============

A running Open edX instance is needed to serve the app's backend APIs. `Tutor`_
in development mode is the usual choice, and ``site.config.dev.tsx`` already
points at its default hostnames.

.. _Tutor: https://github.com/overhangio/tutor

Quickstart
==========

Cloning and Setup
-----------------

1. Clone the repo:

   .. code-block:: bash

     git clone https://github.com/openedx/frontend-app-ora-grading.git

2. Use the version of Node specified in ``.nvmrc``.

3. Stop Tutor, if it's running:

   .. code-block:: bash

     tutor dev stop

4. Tell Tutor that this repo runs in development mode, so it is excluded from
   the container that otherwise serves every frontend app:

   .. code-block:: bash

     tutor mounts add /path/to/frontend-app-ora-grading

5. Start Tutor in development mode. This starts the LMS, Studio and the other
   frontend apps, but not this one, which runs on the host instead:

   .. code-block:: bash

     tutor dev start lms cms mfe

Startup
-------

1. Install npm dependencies:

   .. code-block:: bash

     cd frontend-app-ora-grading && npm install

2. Start the dev server:

   .. code-block:: bash

     npm run dev

The dev server runs on port 1993 under ``/ora-grading`` (see the ``dev`` script
in ``package.json``). The app's only route is ``ora-grading/:locationId``, where
``locationId`` is the ORA's usage key, so a page looks like this:

.. code-block::

  http://apps.local.openedx.io:1993/ora-grading/block-v1:edX+DemoX+Demo_Course+type@openassessment+block@<id>

The dev server's configuration lives in ``site.config.dev.tsx`` at the repo
root.

Linking from the LMS
--------------------

Two LMS settings decide whether and where the LMS sends staff to this app:

- ``ORA_GRADING_MICROFRONTEND_URL`` must point at the app, that is, at
  ``<site>/ora-grading``. The LMS and edx-ora2 build links as
  ``${ORA_GRADING_MICROFRONTEND_URL}/<usage key>``.
- The ``openresponseassessment.enhanced_staff_grader`` waffle flag decides
  which grading links the LMS shows.

With Tutor, the tutor-mfe plugin sets the URL and creates the flag for you.
Without it:

1. Set ``ORA_GRADING_MICROFRONTEND_URL`` in the LMS settings (for the dev
   server above, ``http://apps.local.openedx.io:1993/ora-grading``) and restart
   the LMS.
2. In Django Admin (``<lms>/admin``), go to ``Django-Waffle > Flags`` and add
   and enable ``openresponseassessment.enhanced_staff_grader``.

From there, go to an ORA with a staff grading step and click "View and grade
responses" to start grading.

Developing against a local frontend-base
========================================

This app supports `npm workspaces <https://docs.npmjs.com/cli/using-npm/workspaces>`_,
so you can develop it against a local ``frontend-base`` checkout and see changes
reflected automatically:

.. code-block:: bash

  mkdir -p packages/frontend-base
  sudo mount --bind /path/to/frontend-base packages/frontend-base
  npm install
  npm run dev:packages

Bind mounts are used instead of symlinks because Node resolves symlinks to their
real paths, which breaks hoisted dependency resolution. When you are done,
unmount with ``sudo umount packages/frontend-base``. See the ``dev:packages``
script in ``package.json`` and the workspace targets in the ``Makefile``.

Running tests
=============

.. code-block:: bash

  npm run test

Using it in a site
******************

A site depends on ``@openedx/frontend-app-ora-grading`` and adds
``oraGradingApp`` to the ``apps`` array of its ``site.config``, optionally
overriding its configuration:

.. code-block:: typescript

  import { oraGradingApp } from '@openedx/frontend-app-ora-grading';

  const siteConfig: SiteConfig = {
    // ...
    apps: [
      // ...
      {
        ...oraGradingApp,
        config: {
          SUPPORT_URL: 'https://support.example.com',
        },
      },
    ],
  };

Route and role
==============

The app registers one route, ``ora-grading/:locationId``. Its path is fixed by
the links the LMS and edx-ora2 build, so ``ORA_GRADING_MICROFRONTEND_URL``
should be the site's URL plus ``/ora-grading``.

The app ID is ``org.openedx.frontend.app.oraGrading`` and the route carries the
role ``org.openedx.frontend.role.oraGrading``.

Configuration
=============

The app is not configured by build-time environment variables. Its
configuration merges, in order of increasing precedence, the app's own
``defaultConfig``, the site's ``commonAppConfig``, and the ``config`` given to
the app in the site config, as in the example above.

.. list-table::
   :widths: 30 50 20
   :header-rows: 1

   * - Name
     - Description / Usage
     - Default

   * - ``SUPPORT_URL``
     - The site's support page. When set, the shell header shows its help
       button, linking here, while this app's route is active.
     - ``null``

Back link
=========

The "Back to all open responses" link goes to the open responses tab of the
Instructor Dashboard frontend app when the site includes it (found through the
route role ``org.openedx.frontend.role.instructorDashboard``), and to the
legacy LMS instructor dashboard otherwise.

Getting Help
************

If you're having trouble, we have discussion forums at
https://discuss.openedx.org where you can connect with others in the community.

Our real-time conversations are on Slack. You can request a `Slack
invitation`_, then join our `community Slack workspace`_. Because this is a
frontend repository, the best place to discuss it would be in the
`#wg-frontend channel`_.

For anything non-trivial, the best path is to open an issue in this repository
with as many details about the issue you are facing as you can provide.

https://github.com/openedx/frontend-app-ora-grading/issues

For more information about these options, see the `Getting Help`_ page.

.. _Slack invitation: https://openedx.org/slack
.. _community Slack workspace: https://openedx.slack.com/
.. _#wg-frontend channel: https://openedx.slack.com/archives/C04BM6YC7A6
.. _Getting Help: https://openedx.org/community/connect

License
*******

The code in this repository is licensed under the AGPLv3 unless otherwise
noted.

Please see `LICENSE <LICENSE>`_ for details.

Contributing
************

Contributions are very welcome. Please read `How To Contribute`_ for details.

.. _How To Contribute: https://openedx.org/r/how-to-contribute

This project is currently accepting all types of contributions, bug fixes,
security fixes, maintenance work, or new features. However, please make sure
to have a discussion about your new feature idea with the maintainers prior to
beginning development to maximize the chances of your change being accepted.
You can start a conversation by creating a new issue on this repo summarizing
your idea.

The Open edX Code of Conduct
****************************

All community members are expected to follow the `Open edX Code of Conduct`_.

.. _Open edX Code of Conduct: https://openedx.org/code-of-conduct/

People
******

The assigned maintainers for this component and other project details may be
found in `Backstage`_. Backstage pulls this data from the ``catalog-info.yaml``
file in this repo.

.. _Backstage: https://backstage.openedx.org/catalog/default/component/frontend-app-ora-grading

Reporting Security Issues
*************************

Please do not report security issues in public, and email security@openedx.org
instead.

.. |Codecov| image:: https://img.shields.io/codecov/c/gh/openedx/frontend-app-ora-grading
   :target: https://app.codecov.io/gh/openedx/frontend-app-ora-grading
   :alt: Codecov
.. |npm_version| image:: https://img.shields.io/npm/v/@openedx/frontend-app-ora-grading.svg
   :target: https://www.npmjs.com/package/@openedx/frontend-app-ora-grading
   :alt: npm version
.. |npm_downloads| image:: https://img.shields.io/npm/dt/@openedx/frontend-app-ora-grading.svg
   :target: https://www.npmjs.com/package/@openedx/frontend-app-ora-grading
   :alt: npm downloads
.. |license| image:: https://img.shields.io/github/license/openedx/frontend-app-ora-grading.svg
   :target: https://github.com/openedx/frontend-app-ora-grading/blob/master/LICENSE
   :alt: License
.. |semantic-release| image:: https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg
   :target: https://github.com/semantic-release/semantic-release
   :alt: semantic-release
