'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Clara Answers Dashboard</h1>
          <p className="text-muted-foreground">
            AI-powered call automation system for generating intelligent agent specifications
          </p>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Accounts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">10</div>
              <p className="text-xs text-muted-foreground mt-1">Demo + Onboarding</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Agent Specs Generated</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">15</div>
              <p className="text-xs text-muted-foreground mt-1">v1 and v2 versions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">System Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge className="bg-green-500/10 text-green-700">Active</Badge>
              <p className="text-xs text-muted-foreground mt-1">All pipelines running</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Start</CardTitle>
            <CardDescription>Common actions and workflows</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <h3 className="font-semibold mb-2">View Agent Specifications</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Browse all generated agent specifications for demo and onboarding calls
                </p>
                <Button variant="outline" size="sm">
                  View Specs →
                </Button>
              </div>

              <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <h3 className="font-semibold mb-2">Run Full Pipeline</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Process all transcripts through extraction and specification generation
                </p>
                <Button variant="outline" size="sm">
                  Run Pipeline →
                </Button>
              </div>

              <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <h3 className="font-semibold mb-2">View System Logs</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Check detailed logs from pipeline executions and error tracking
                </p>
                <Button variant="outline" size="sm">
                  View Logs →
                </Button>
              </div>

              <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <h3 className="font-semibold mb-2">Documentation</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Read setup guides, architecture docs, and API references
                </p>
                <Button variant="outline" size="sm">
                  Read Docs →
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* System Info */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>System Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Framework:</span>
              <span className="font-medium">Next.js 16</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Runtime:</span>
              <span className="font-medium">Node.js</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Database:</span>
              <span className="font-medium">File-based JSON output</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Deployment:</span>
              <span className="font-medium">Vercel</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
