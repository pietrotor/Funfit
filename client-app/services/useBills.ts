import { useEffect, useState } from 'react'
import { BillPaginationInterface } from '@/interfaces/paginationInterfaces'
import UseDebouncedValue from '@/hooks/UseDebouncedValue'
import { StatusEnum, useGetBillsLazyQuery } from '@/graphql/graphql-types'
import { showSuccessToast } from '@/components/atoms/Toast/toasts'

const useBills = () => {
  const [variables, setVariables] = useState<BillPaginationInterface>()
  const [filter, setFilter] = useState<string>()
  const filtroDebounced = UseDebouncedValue(filter, 500)

  const [getSales, { data, loading, refetch }] = useGetBillsLazyQuery({
    fetchPolicy: 'network-only',
    variables: {
      billPaginationInput: {
        filter: filtroDebounced,
        page: variables?.currentPage,
        rows: variables?.rows || 30,
        endDate: variables?.endDate || new Date().toISOString().split('T')[0],
        initialDate:
          variables?.initialDate ||
          new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            .toISOString()
            .split('T')[0],
        branchId: variables?.branchId
      }
    },
    onCompleted: result => {
      if (result.getBills?.status === StatusEnum.ERROR) {
        showSuccessToast(
          result.getBills?.message || 'Error al cargar los productos',
          'error'
        )
      }
    },
    onError(error) {
      console.log('🚀 ~ onError ~ error:', error)
    }
  })

  // Use useEffect to handle changes in variables
  useEffect(() => {
    if (!variables?.branchId) return
    getSales({
      variables: {
        billPaginationInput: {
          filter: filtroDebounced,
          page: variables?.currentPage,
          rows: variables?.rows,
          endDate: variables?.endDate,
          initialDate: variables?.initialDate,
          branchId: variables?.branchId
        }
      }
    })
  }, [variables, filtroDebounced, getSales])

  // A new search can have fewer pages than the one the user is on.
  const handleFilter = (value: string) => {
    setFilter(value)
    setVariables(prevVariables => ({ ...prevVariables, currentPage: 1 }))
  }

  return {
    data,
    loading,
    refetch,
    variables,
    setVariables,
    setFilter: handleFilter
  }
}

export { useBills }
