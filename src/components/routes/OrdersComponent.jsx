"use client"


import { authenticatedFetch } from '@/lib/authenticatedFetch';
import { useState, useEffect } from "react"
import { Package, Calendar, Truck, ChevronRight, Clock, CheckCircle2, XCircle, Tag, ArrowRight } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import LoadingSpinner from "@/components/common/LoadingSpinner"
import { formatPrice } from "@/utils/formatters"
import Image from "next/image"


const OrdersContainer = ({ children }) => (
  <div className="min-h-screen bg-background text-foreground py-12 px-4 transition-colors duration-300">{children}</div>
)

const Container = ({ children }) => <div className="max-w-5xl mx-auto space-y-10">{children}</div>

const Header = ({ children }) => (
  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-8">
    <div className="space-y-2">{children}</div>
  </div>
)

const Title = ({ children }) => <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{children}</h1>

const Subtitle = ({ children }) => <p className="text-muted-foreground text-lg max-w-md">{children}</p>

const FilterTabs = ({ children }) => (
  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
    <div className="flex bg-muted p-1 rounded-full border border-border">{children}</div>
  </div>
)

const FilterTab = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`
      py-2 px-6 rounded-full text-sm font-medium transition-all duration-200 whitespace-nowrap
      ${active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}
    `}
  >
    {children}
  </button>
)

const getStatusConfig = (status) => {
  switch (status) {
    case "pending":
      return {
        classes:
          "bg-amber-100/50 text-amber-900 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800/50",
        icon: Clock,
      }
    case "processing":
      return {
        classes:
          "bg-blue-100/50 text-blue-900 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800/50",
        icon: Package,
      }
    case "shipped":
      return {
        classes:
          "bg-indigo-100/50 text-indigo-900 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-300 dark:border-indigo-800/50",
        icon: Truck,
      }
    case "delivered":
      return {
        classes:
          "bg-emerald-100/50 text-emerald-900 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800/50",
        icon: CheckCircle2,
      }
    case "cancelled":
      return {
        classes:
          "bg-rose-100/50 text-rose-900 border-rose-200 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800/50",
        icon: XCircle,
      }
    default:
      return {
        classes: "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700",
        icon: Package,
      }
  }
}

const OrderCard = ({ children }) => (
  <div className="group bg-card border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-300">
    {children}
  </div>
)

const OrderHeader = ({ children, status }) => {
  const { icon: StatusIcon, classes } = getStatusConfig(status)
  return (
    <div className="p-6 md:p-8 flex flex-col md:flex-row justify-between items-start gap-6 border-b border-border bg-gradient-to-b from-background to-card/50">
      <div className="space-y-3 flex-1">
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${classes}`}
        >
          <StatusIcon size={14} />
          {status || "pending"}
        </div>
        {children}
      </div>
    </div>
  )
}

const ShippingStatus = ({ order }) => {
  const awb = order.awb || order.awb_code || order.fship?.awb || null
  const courier = order.courier_name || order.fship?.courier || "Standard Shipping"
  const trackingUrl = order.tracking_url || order.fship?.tracking_url || null

  if (!awb && !courier) return null

  return (
    <div className="mt-4 p-4 rounded-xl bg-muted/50 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-background rounded-lg border border-border shadow-sm">
          <Truck size={18} className="text-primary" />
        </div>
        <div>
          <p className="text-sm font-bold">{courier}</p>
          {awb && (
            <p className="text-xs text-muted-foreground">
              Tracking: <span className="font-mono">{awb}</span>
            </p>
          )}
        </div>
      </div>
      {trackingUrl && (
        <a
          href={trackingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-full text-xs font-bold hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          Track Shipment <ArrowRight size={14} />
        </a>
      )}
    </div>
  )
}

const OrderItem = ({ item }) => {
  const hasImage = !!item.productImage
  return (
    <div className="flex items-center gap-5 p-4 rounded-xl hover:bg-muted/30 transition-colors">
      <div className="relative w-20 h-20 bg-muted rounded-lg overflow-hidden border border-border shrink-0">
        {hasImage ? (
          <Image
            src={item.productImage || "/placeholder.svg"}
            alt={item.productName}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Tag size={20} />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-bold text-base truncate">{item.productName}</h4>
        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
          <span>{formatPrice(item.price)}</span>
          <span className="w-1 h-1 bg-border rounded-full" />
          <span>Qty: {item.quantity}</span>
        </div>
      </div>
    </div>
  )
}


const statusOptions = [
  { key: "all", label: "All Orders" },
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
]

const OrdersComponent = () => {
  const [orders, setOrders] = useState([])
  const [filteredOrders, setFilteredOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState("all")

  const { currentUser } = useAuth()

  useEffect(() => {
    const fetchOrders = async () => {
      if (!currentUser) return
      setLoading(true)
      try {
        const response = await authenticatedFetch(`/api/orders?userId=${currentUser.uid}`)
        const data = await response.json()
        if (data.error) throw new Error(data.error)
        setOrders(data.orders)
        setFilteredOrders(data.orders)
      } catch (error) {
        console.error("[v0] Error fetching orders:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchOrders()
  }, [currentUser])

  useEffect(() => {
    if (activeFilter === "all") {
      setFilteredOrders(orders)
    } else {
      setFilteredOrders(orders.filter((order) => order.status === activeFilter))
    }
  }, [orders, activeFilter])

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A"
    let date
    if (timestamp?.toDate) date = timestamp.toDate()
    else if (typeof timestamp === "number") date = new Date(timestamp)
    else if (typeof timestamp === "string") {
      const parsed = new Date(timestamp)
      if (!isNaN(parsed)) date = parsed
    }
    if (!date || isNaN(date.getTime())) return "N/A"
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  if (loading) {
    return (
      <OrdersContainer>
        <Container>
          <div className="flex flex-col justify-center items-center h-96 gap-4">
            <LoadingSpinner />
            <p className="text-muted-foreground animate-pulse">Retrieving your archives...</p>
          </div>
        </Container>
      </OrdersContainer>
    )
  }

  return (
    <OrdersContainer>
      <Container>
        <Header>
          <div>
            <Title>Purchase Archive</Title>
            <Subtitle>Manage your curated collection and recent acquisitions.</Subtitle>
          </div>
          <FilterTabs>
            {statusOptions.map((option) => (
              <FilterTab
                key={option.key}
                active={activeFilter === option.key}
                onClick={() => setActiveFilter(option.key)}
              >
                {option.label}
              </FilterTab>
            ))}
          </FilterTabs>
        </Header>

        {filteredOrders.length > 0 ? (
          <div className="grid gap-8">
            {filteredOrders.map((order) => (
              <OrderCard key={order.id}>
                <OrderHeader status={order.status}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight">
                        {order.type === "sale" ? "Sale" : "Order"} #{order.id.slice(-8).toUpperCase()}
                      </h3>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={14} className="text-primary" />
                          {formatDate(order.createdAt)}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Package size={14} className="text-primary" />
                          {order.items?.length || 0} items
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest mb-1">
                        Total Amount
                      </p>
                      <p className="text-3xl font-bold text-primary">{formatPrice(order.total || 0)}</p>
                    </div>
                  </div>
                  <ShippingStatus order={order} />
                </OrderHeader>

                <div className="p-6 md:p-8 space-y-6">
                  <div className="flex items-center justify-between">
                    <h5 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Order Items</h5>
                    <a
                      href={`/orders/${order.id}`}
                      className="group inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline underline-offset-4 transition-all"
                    >
                      Track your order <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </a>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {order.items?.map((item, index) => (
                      <OrderItem key={index} item={item} />
                    ))}
                  </div>
                </div>
              </OrderCard>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 px-6 bg-muted/30 rounded-3xl border border-dashed border-border">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-background rounded-full mb-8 shadow-sm border border-border">
              <Package size={48} className="text-muted-foreground/40" />
            </div>
            <h2 className="text-3xl font-bold mb-4">
              {activeFilter === "all" ? "Empty Archive" : `No ${activeFilter} pieces`}
            </h2>
            <p className="text-muted-foreground max-w-sm mx-auto mb-10">
              {activeFilter === "all"
                ? "Your collection is waiting to be started. Browse our curated pieces to make your first acquisition."
                : `You haven't archived any items with the status "${activeFilter}" yet.`}
            </p>
            <a
              href="/shop"
              className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-full font-bold hover:scale-105 transition-transform"
            >
              Start Collecting <ArrowRight size={18} />
            </a>
          </div>
        )}
      </Container>
    </OrdersContainer>
  )
}

export default OrdersComponent