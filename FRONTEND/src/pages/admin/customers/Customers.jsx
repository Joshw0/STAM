
import React, { useEffect, useRef, useState } from "react";

import { Link } from "react-router-dom";

import {
    Users,
    UserCheck,
    UserX,
    UserPlus,
    Search,
    ChevronLeft,
    ChevronRight,
    Eye,
    RefreshCw
} from "lucide-react";

import adminCustomerApi from "../../../services/adminCustomerApi";

import "./Customers.css";


function Customers() {

    const [customers, setCustomers] = useState([]);

    const [stats, setStats] = useState({});

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [page, setPage] = useState(1);

    const [totalPages, setTotalPages] = useState(1);

    const [totalCount, setTotalCount] = useState(0);

    const [search, setSearch] = useState("");
    const [email, setEmail] = useState("");

    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [debouncedEmail, setDebouncedEmail] = useState("");

    const requestIdRef = useRef(0);

    const [accountStatus, setAccountStatus] = useState("all");

    const [registration, setRegistration] = useState("all");


    const fetchStats = async () => {

        try {

            const response = await adminCustomerApi.getStats();

            setStats(response.data.stats || {});

        } catch (err) {

            console.error("Customer stats error:", err);

        }

    };


const fetchCustomers = async (
    currentPage = page,
    searchValue = debouncedSearch,
    emailValue = debouncedEmail
) => {
    const requestId = ++requestIdRef.current;

    try {
        setLoading(true);
        setError("");

        const response = await adminCustomerApi.getCustomers({
            page: currentPage,
            page_size: 10,
            search: searchValue,
            email: emailValue,
            status: accountStatus,
            registration,
        });

        if (requestId !== requestIdRef.current) return;

        const result = response.data.results;

        setCustomers(result.customers || []);
        setTotalCount(response.data.count || 0);

        setTotalPages(
            Math.max(
                1,
                Math.ceil((response.data.count || 0) / 10)
            )
        );

    } catch (err) {
        if (requestId !== requestIdRef.current) return;

        console.error("Customer fetch error:", err);

        setError(
            err.response?.data?.detail ||
            "Unable to load customers."
        );

        setCustomers([]);
        setTotalCount(0);
        setTotalPages(1);

    } finally {
        if (requestId === requestIdRef.current) {
            setLoading(false);
        }
    }
};

useEffect(() => {
    const timer = setTimeout(() => {
        setDebouncedSearch(search.trim());
        setDebouncedEmail(email.trim());
    }, 700);

    return () => clearTimeout(timer);

}, [search, email]);


useEffect(() => {
    fetchCustomers(page, debouncedSearch, debouncedEmail);

}, [
    page,
    debouncedSearch,
    debouncedEmail,
    accountStatus,
    registration
]);


    const resetFilters = () => {

        setSearch("");
        setEmail("");
        setAccountStatus("all");
        setRegistration("all");
        setPage(1);

    };


    const statusClass = (value) => {

        return `customer-status status-${value}`;

    };


    const formatDate = (value) => {

        return new Date(value).toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );

    };


    return (

        <div className="customer-page">

            <div className="customer-heading">

                <div>
                    <p className="customer-eyebrow">
                        ADMINISTRATION / ACCOUNTS
                    </p>

                    <h1>Manage Customers</h1>

                    <p>
                        Review registered player accounts and
                        manage marketplace access.
                    </p>
                </div>

                <button
                    className="customer-refresh"
                    onClick={() => {
                        fetchStats();
                        fetchCustomers(1);
                        setPage(1);
                    }}
                >
                    <RefreshCw size={16}/>
                    Refresh
                </button>

            </div>


            {/* STATISTICS */}

            <section className="customer-stats">

                <StatCard
                    title="Total Customers"
                    value={stats.total_customers}
                    icon={Users}
                />

                <StatCard
                    title="Active Customers"
                    value={stats.active_customers}
                    icon={UserCheck}
                />

                <StatCard
                    title="Restricted"
                    value={stats.restricted_customers}
                    icon={UserX}
                />

                <StatCard
                    title="New This Week"
                    value={stats.new_customers_last_7_days}
                    icon={UserPlus}
                />

            </section>


            {/* FILTERS */}

            <section className="customer-filter-card">

                <div className="filter-field">

                    <label>Search Customer</label>

                    <div className="filter-input">

                        <Search size={17}/>

                        <input
                            type="search"
                            placeholder="Name or username..."
                            value={search}
                            onChange={e => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                        />

                    </div>

                </div>


                <div className="filter-field">

                    <label>Search Email</label>

                    <input
                        type="search"
                        placeholder="email@example.com"
                        value={email}
                        onChange={e => {
                            setEmail(e.target.value);
                            setPage(1);
                        }}
                    />

                </div>


                <div className="filter-field">

                    <label>Account Status</label>

                    <select
                        value={accountStatus}
                        onChange={e => {
                            setAccountStatus(e.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="all">All Accounts</option>
                        <option value="active">Active</option>
                        <option value="restricted">Restricted</option>
                        <option value="deactivated">Deactivated</option>
                        <option value="inactive">Inactive</option>
                    </select>

                </div>


                <div className="filter-field">

                    <label>Registration Date</label>

                    <select
                        value={registration}
                        onChange={e => {
                            setRegistration(e.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="all">All Time</option>
                        <option value="7d">Last 7 Days</option>
                        <option value="30d">Last 30 Days</option>
                        <option value="90d">Last 90 Days</option>
                    </select>

                </div>

                <button
                    className="filter-reset"
                    onClick={resetFilters}
                >
                    Clear Filters
                </button>

            </section>


            {/* CUSTOMER TABLE */}

            <section className="customer-table-card">

                <div className="table-heading">

                    <div>
                        <h2>Customer Directory</h2>

                        <p>
                            {totalCount.toLocaleString("en-IN")}
                            {" "}registered accounts
                        </p>
                    </div>

                </div>


                {error && (
                    <div className="customer-error">
                        {error}
                    </div>
                )}


                {loading ? (

                    <div className="customer-loading">
                        <RefreshCw className="loading-spin"/>
                        Loading customers...
                    </div>

                ) : customers.length === 0 ? (

                    <div className="customer-empty">
                        <Users size={35}/>
                        <h3>No customers found</h3>
                        <p>Try changing your search or filters.</p>
                        <button onClick={resetFilters}>
                            Clear Filters
                        </button>
                    </div>

                ) : (

                    <div className="customer-table-scroll">

                        <table className="customer-table">

                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Username</th>
                                    <th>Email</th>
                                    <th>Registration Date</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>

                                {customers.map(customer => (

                                    <tr key={customer.id}>

                                        <td>
                                            <div className="customer-name-cell">

                                                <div className="customer-avatar">
                                                    {(customer.full_name || "U")
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                <strong>
                                                    {customer.full_name}
                                                </strong>

                                            </div>
                                        </td>

                                        <td>
                                            @{customer.username}
                                        </td>

                                        <td>
                                            {customer.email}
                                        </td>

                                        <td>
                                            {formatDate(customer.date_joined)}
                                        </td>

                                        <td>
                                            <span className={statusClass(
                                                customer.account_status
                                            )}>
                                                {customer.account_status}
                                            </span>
                                        </td>

                                        <td>
                                            <Link
                                                to={`/admin/customers/${customer.id}`}
                                                className="customer-view-btn"
                                            >
                                                <Eye size={15}/>
                                                View Details
                                            </Link>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}


                {!loading && customers.length > 0 && (

                    <div className="customer-pagination">

                        <span>
                            Showing{" "}
                            {((page - 1) * 10) + 1}
                            {" – "}
                            {Math.min(page * 10, totalCount)}
                            {" of "}
                            {totalCount}
                        </span>

                        <div>

                            <button
                                disabled={page <= 1}
                                onClick={() => setPage(p => p - 1)}
                            >
                                <ChevronLeft size={18}/>
                            </button>

                            <span>
                                {page} / {totalPages}
                            </span>

                            <button
                                disabled={page >= totalPages}
                                onClick={() => setPage(p => p + 1)}
                            >
                                <ChevronRight size={18}/>
                            </button>

                        </div>

                    </div>

                )}

            </section>

        </div>

    );

}


function StatCard({ title, value, icon: Icon }) {

    return (

        <div className="customer-stat-card">

            <div>
                <span>{title}</span>
                <Icon size={20}/>
            </div>

            <strong>
                {value === undefined
                    ? "—"
                    : Number(value).toLocaleString("en-IN")}
            </strong>

        </div>

    );

}


export default Customers;
