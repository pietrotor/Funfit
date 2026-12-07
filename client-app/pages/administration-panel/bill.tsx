import { GetServerSideProps } from 'next'
import React, { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useDisclosure } from '@nextui-org/react'
import { Download, TrendingDown } from 'lucide-react'
import AdministrationLayout from '@/components/templates/layouts'
import { authUserHeader } from '@/utils/verificationUser'
import { useBills } from '@/services/useBills'
import { BillForm, BillTable } from '@/components/index'
import { BillPaginationInterface } from '@/interfaces/paginationInterfaces'
import { useBillController } from '@/hooks/use-bill-controller'
import { AdminButton } from '@/components/atoms/Button/AdminButton'
import { ConfirmModal } from '@/components/atoms/modals/ConfirmModal'
import ExportModal from '@/components/atoms/modals/ExportModal'
import InputComponent from '@/components/atoms/Input'
import PageHeader from '@/components/molecules/PageHeader'
import StatCard from '@/components/molecules/StatCard'
import { formatBs } from '@/utils/formatBs'
import { getAuthHeaders } from '@/utils/authHeaders'
import { useBillsSummary } from '@/services/useBillsSummary'
import { useAppSelector } from '@/store/index'

const BillPage = ({ user }: { user: any }) => {
  const { currentBranch } = useAppSelector(state => state.branchReducer)
  const { control, watch } = useForm({
    defaultValues: {
      initialDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        .toISOString()
        .split('T')[0],
      endDate: new Date().toISOString().split('T')[0]
    }
  })
  const { data, loading, refetch, setFilter, setVariables, variables } =
    useBills()
  const {
    data: dataSummary,
    refetch: refetchSummary,
    setVariables: setSummaryVariables
  } = useBillsSummary()
  const {
    disclosure,
    isMutating,
    onSubmit,
    onDelete,
    handleDelete,
    deleteDisclosure
  } = useBillController()
  const initialDate = watch('initialDate')
  const endDate = watch('endDate')

  // The totals come from the server response, the local state only keeps the
  // filters and the page the user asked for.
  const billsResponse = data?.getBills
  const pagination: BillPaginationInterface = {
    ...variables,
    currentPage: variables?.currentPage || 1,
    rows: variables?.rows || billsResponse?.rows || 30,
    totalPages: billsResponse?.totalPages || 1,
    totalRecords: billsResponse?.totalRecords || 0
  }

  const [exportStatus, setExportStatus] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle')
  const [exportError, setExportError] = useState('')
  const exportModal = useDisclosure()

  // Downloads the same branch and date range the table is showing.
  const handleExportToExcel = async () => {
    try {
      setExportStatus('loading')
      setExportError('')
      exportModal.onOpen()

      const params = new URLSearchParams({
        branchId: currentBranch.id,
        initialDate,
        endDate
      })
      const backendUrl =
        process.env.NEXT_PUBLIC_BACKENDURL?.replace('/graphql-api', '') ||
        'http://localhost:4000'
      const response = await fetch(
        `${backendUrl}/api/bills/export?${params.toString()}`,
        { headers: getAuthHeaders() }
      )
      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? 'Tu sesión expiró, vuelve a iniciar sesión'
            : 'Error al exportar'
        )
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `gastos_${currentBranch.name}_${initialDate}_${endDate}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setExportStatus('success')
    } catch (error: any) {
      console.error('Error al exportar:', error)
      setExportError(error.message || 'Error al exportar el archivo Excel')
      setExportStatus('error')
    }
  }

  const handleCloseExportModal = () => {
    exportModal.onClose()
    if (exportStatus === 'error') setExportStatus('idle')
  }

  useEffect(() => {
    if (!currentBranch.id) return
    setVariables(prevVariables => ({
      ...prevVariables,
      initialDate,
      endDate,
      branchId: currentBranch.id,
      currentPage: 1
    }))
    setSummaryVariables(prevVariables => ({
      ...prevVariables,
      initialDate,
      endDate,
      branchId: currentBranch.id
    }))
  }, [currentBranch.id, initialDate, endDate])
  return (
    <>
      <AdministrationLayout user={user}>
        <div className="m-auto w-full">
          <PageHeader
            title="Gastos"
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportToExcel}
                  disabled={exportStatus === 'loading' || !currentBranch.id}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-darken focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Download className="h-4 w-4" aria-hidden />
                  Exportar a Excel
                </button>
                <AdminButton
                  onClick={disclosure.onOpen}
                  color="secondary"
                  text="Agregar nuevo gasto"
                  iconName="Box"
                />
              </div>
            }
          />
          <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:max-w-xl">
              <InputComponent
                isRequired={false}
                name="initialDate"
                label="Fecha inicial"
                type="date"
                className="rounded-md bg-white"
                control={control}
                defaultValue={
                  new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                    .toISOString()
                    .split('T')[0]
                }
              />
              <InputComponent
                isRequired={false}
                name="endDate"
                label="Fecha final"
                type="date"
                defaultValue={new Date().toISOString().split('T')[0]}
                className="rounded-md bg-white"
                control={control}
              />
            </div>
            <StatCard
              label="Egresos"
              value={formatBs(dataSummary?.getBillSummary?.data || 0)}
              icon={TrendingDown}
              tone="danger"
            />
          </div>
          <div className="py-3">
            <BillTable
              items={data?.getBills?.data || []}
              loading={loading}
              onChangePage={page =>
                setVariables({ ...variables, currentPage: page })
              }
              onChangeRow={row =>
                setVariables({ ...variables, rows: row, currentPage: 1 })
              }
              onFilter={setFilter}
              pagination={pagination}
              onDelete={handleDelete}
            />
          </div>
        </div>
      </AdministrationLayout>
      <BillForm
        isOpen={disclosure.isOpen}
        onClose={disclosure.onClose}
        isLoading={isMutating}
        onSubmit={data =>
          onSubmit(
            { ...data, branchId: currentBranch.id },
            () => {
              refetch()
              refetchSummary()
            }
          )
        }
      />
      <ExportModal
        isOpen={exportModal.isOpen}
        onClose={handleCloseExportModal}
        status={exportStatus}
        errorMessage={exportError}
      />
      <ConfirmModal
        cancelText="Cancelar"
        color="error"
        confirmText="Eliminar"
        loading={isMutating}
        name="trash"
        title="Eliminar Registro"
        onConfirm={() =>
          onDelete(() => {
            refetch()
            refetchSummary()
          })
        }
        message={'¿Esta seguro de eliminar este registro?'}
        isOpen={deleteDisclosure.isOpen}
        onClose={deleteDisclosure.onClose}
      />
    </>
  )
}

export default BillPage

export const getServerSideProps: GetServerSideProps = async ctx =>
  await authUserHeader(ctx)
