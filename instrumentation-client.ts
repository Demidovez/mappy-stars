import * as Sentry from "@sentry/nextjs";

import { getSentryClientOptions } from "./src/shared/config/sentry-init";

Sentry.init(getSentryClientOptions());

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
