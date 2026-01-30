import { client } from '@/lib/rpc'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: HomePage
})

function HomePage() {
  const helloQuery = useQuery({
    queryKey: ['health', 'hello'],
    queryFn: () => client.health.hello({ name: 'World' })
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Welcome to Starter</h1>
        <p className="mt-2 text-lg text-gray-600">
          A production-ready Cloudflare Workers starter template.
        </p>
      </div>

      <div className="rounded-lg bg-white p-6 shadow">
        <h2 className="text-lg font-medium text-gray-900">API Health Check</h2>
        <div className="mt-4">
          {helloQuery.isLoading && <p className="text-gray-500">Loading...</p>}
          {helloQuery.isError && <p className="text-red-600">Error: {helloQuery.error.message}</p>}
          {helloQuery.isSuccess && <p className="text-green-600">{helloQuery.data.message}</p>}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <FeatureCard title="oRPC" description="Type-safe RPC with end-to-end TypeScript support" />
        <FeatureCard
          title="TanStack Query"
          description="Powerful data fetching with caching and synchronization"
        />
        <FeatureCard
          title="TanStack Router"
          description="File-based routing with type-safe navigation"
        />
        <FeatureCard
          title="Cloudflare Workers"
          description="Edge-first serverless compute platform"
        />
        <FeatureCard title="Drizzle ORM" description="Type-safe database access with PostgreSQL" />
        <FeatureCard
          title="Event-Driven"
          description="Queue-based event system with fan-out pattern"
        />
      </div>
    </div>
  )
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h3 className="text-lg font-medium text-gray-900">{title}</h3>
      <p className="mt-2 text-sm text-gray-500">{description}</p>
    </div>
  )
}
