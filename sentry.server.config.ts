import * as Sentry from "@sentry/nextjs";

import { getSentryServerOptions } from "./src/shared/config/sentry-init";

Sentry.init(getSentryServerOptions());
