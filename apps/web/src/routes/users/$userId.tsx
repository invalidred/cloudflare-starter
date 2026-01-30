import { client } from '@/lib/rpc'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'

export const Route = createFileRoute('/users/$userId')({
  component: UserDetailPage
})

function UserDetailPage() {
  const { userId } = Route.useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const userQuery = useQuery({
    queryKey: ['users', 'get', userId],
    queryFn: () => client.users.get({ userId })
  })

  const deleteUser = useMutation({
    mutationFn: (data: { userId: string }) => client.users.delete(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      navigate({ to: '/users' })
    }
  })

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this user?')) {
      deleteUser.mutate({ userId })
    }
  }

  if (userQuery.isLoading) {
    return <div className="text-center text-gray-500">Loading user...</div>
  }

  if (userQuery.isError) {
    return (
      <div className="text-center">
        <p className="text-red-600">Error: {userQuery.error.message}</p>
        <Link to="/users" className="mt-4 text-indigo-600 hover:text-indigo-900">
          Back to users
        </Link>
      </div>
    )
  }

  const user = userQuery.data

  if (!user) {
    return <div className="text-center text-gray-500">User not found</div>
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link to="/users" className="text-sm text-gray-500 hover:text-gray-700">
            &larr; Back to users
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
            {user.name ?? 'Unnamed User'}
          </h1>
        </div>
      </div>

      <div className="rounded-lg bg-white p-6 shadow">
        <dl className="divide-y divide-gray-200">
          <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4">
            <dt className="text-sm font-medium text-gray-500">ID</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:mt-0">{user.id}</dd>
          </div>
          <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4">
            <dt className="text-sm font-medium text-gray-500">Email</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:mt-0">{user.email}</dd>
          </div>
          <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4">
            <dt className="text-sm font-medium text-gray-500">Name</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:mt-0">{user.name ?? '-'}</dd>
          </div>
          <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4">
            <dt className="text-sm font-medium text-gray-500">Created</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:mt-0">
              {new Date(user.createdAt).toLocaleString()}
            </dd>
          </div>
          <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4">
            <dt className="text-sm font-medium text-gray-500">Updated</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:mt-0">
              {new Date(user.updatedAt).toLocaleString()}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteUser.isPending}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-500 disabled:opacity-50"
          >
            {deleteUser.isPending ? 'Deleting...' : 'Delete User'}
          </button>
        </div>
      </div>
    </div>
  )
}
