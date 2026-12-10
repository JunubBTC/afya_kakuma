#!/bin/bash
cd /c/Users/Bhang/Desktop/NAATH/afya_kakuma

# Create root level dirs
mkdir -p .github .vscode docs scripts docker-compose.yml

# Create apps/web dirs
mkdir -p apps/web/public
mkdir -p apps/web/src/assets
mkdir -p apps/web/src/components/patient
mkdir -p apps/web/src/components/triage
mkdir -p apps/web/src/components/clinical
mkdir -p apps/web/src/components/pharmacy
mkdir -p apps/web/src/components/nutrition
mkdir -p apps/web/src/components/common
mkdir -p apps/web/src/db
mkdir -p apps/web/src/hooks
mkdir -p apps/web/src/i18n
mkdir -p apps/web/src/pages
mkdir -p apps/web/src/services
mkdir -p apps/web/src/store
mkdir -p apps/web/src/sync/utils
mkdir -p apps/web/tailwind.config.js
mkdir -p apps/web/vite.config.js
mkdir -p apps/web/package.json

# Create apps/auth dirs - creating parent dirs first
mkdir -p apps/auth/public
mkdir -p apps/auth/src
mkdir -p apps/auth/src/app
mkdir -p apps/auth/src/app/(auth)
mkdir -p apps/auth/src/app/(auth)
mkdir -p apps/auth/src/app/(auth)/api
mkdir -p apps/auth/src/app/(auth)/api/auth
mkdir -p apps/auth/src/app/(auth)/api/auth/[[...nextauth]]
mkdir -p apps/auth/src/layout.js
mkdir -p apps/auth/src/page.js
mkdir -p apps/auth/next.config.js
mkdir -p apps/auth/tailwind.config.js
mkdir -p apps/auth/package.json

# Create apps/api dirs
mkdir -p apps/api/src/config
mkdir -p apps/api/src/middlewares
mkdir -p apps/api/src/modules/patients
mkdir -p apps/api/src/modules/encounters
mkdir -p apps/api/src/modules/pharmacy
mkdir -p apps/api/src/modules/nutrition
mkdir -p apps/api/src/modules/mhpss
mkdir -p apps/api/src/modules/billing
mkdir -p apps/api/src/modules/reporting
mkdir -p apps/api/src/routes
mkdir -p apps/api/src/services
mkdir -p apps/api/src/utils
mkdir -p apps/api/src/workers
mkdir -p apps/api/package.json

# Create packages dirs
mkdir -p packages/db/prisma
mkdir -p packages/ui/src/components/button
mkdir -p packages/ui/src/components/input
mkdir -p packages/ui/src/components/card
mkdir -p packages/ui/src/components/modal
mkdir -p packages/ui/src/components/badge
mkdir -p packages/ui/src/styles
mkdir -p packages/shared/src/types
mkdir -p packages/shared/src/constants
mkdir -p packages/shared/src/utils

echo "All directories created successfully"