
import React, { useEffect, useState } from "react";

import {
    Link,
    useParams
} from "react-router-dom";

import {
    ArrowLeft,
    Calendar,
    Mail,
    User,
    ShieldCheck,
    Settings,
    Clock,
    RefreshCw
} from "lucide-react";

import adminCustomerApi from "../../../services/adminCustomerApi";

import "./Customers.css";


function CustomerDetails() {

    const { id } = useParams();

    const [customer, setCustomer] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    useEffect(() => {

        const fetchCustomer = async () => {

            try {

                setLoading(true);

                const response = await adminCustomerApi.getCustomer(id);

                setCustomer(response.data.customer);

            } catch (err) {

                setError(
                    err.response?.data?.message ||
                    "Unable to load customer details."
                );

            } finally {

                setLoading(false);

            }

        };

        fetchCustomer();

    }, [id]);


    if (loading) {

        return (
            <div className="customer-loading">
                <RefreshCw className="loading-spin"/>
                Loading customer details...
            </div>
        );

    }


    if (error || !customer) {

        return (
            <div className="customer-error">
                {error || "Customer not found."}
                <Link to="/admin/customers">
                    Back to Customers
                </Link>
            </div>
        );

    }


    const status = customer.account_status;


    return (

        <div className="customer-page">

            <div className="customer-breadcrumb">

                <Link to="/admin/dashboard">
                    Dashboard
                </Link>

                <span>/</span>

                <Link to="/admin/customers">
                    Customers
                </Link>

                <span>/</span>

                <span>{customer.full_name}</span>

            </div>


            <div className="customer-detail-header">

<div className="customer-detail-avatar">
    {customer.profile_image ? (
        <img
            src={customer.profile_image}
            alt={customer.full_name}
            onError={(e) => {
                e.currentTarget.style.display = "none";
            }}
        />
    ) : (
        customer.full_name?.charAt(0).toUpperCase() || "G"
    )}
</div>

                <div className="customer-detail-title">

                    <div className="customer-title-row">

                        <h1>{customer.full_name}</h1>

                        <span className={`customer-status status-${status}`}>
                            {status}
                        </span>

                    </div>

                    <p>@{customer.username}</p>

                    <span>{customer.email}</span>

                </div>

                <Link
                    to={`/admin/customers/${id}/manage`}
                    className="customer-primary-btn"
                >
                    <Settings size={17}/>
                    Manage Account
                </Link>

            </div>


            <section className="customer-detail-grid">

                <div className="customer-detail-card">

                    <h2>
                        <User size={18}/>
                        Customer Information
                    </h2>

                    <DetailRow
                        label="Customer ID"
                        value={`CUS-${String(customer.id).padStart(5, "0")}`}
                    />

                    <DetailRow
                        label="Full Name"
                        value={customer.full_name}
                    />

                    <DetailRow
                        label="Username"
                        value={`@${customer.username}`}
                    />

                    <DetailRow
                        label="Email Address"
                        value={customer.email}
                    />

                    <DetailRow
                        label="Account Status"
                        value={status}
                    />

                    <DetailRow
                        label="Django Account Active"
                        value={customer.is_active ? "Yes" : "No"}
                    />

                </div>


                <div className="customer-detail-card">

                    <h2>
                        <ShieldCheck size={18}/>
                        Account Information
                    </h2>

                    <DetailRow
                        label="Registration Date"
                        value={new Date(
                            customer.date_joined
                        ).toLocaleString("en-IN")}
                    />

                    <DetailRow
                        label="Last Login"
                        value={
                            customer.last_login
                                ? new Date(
                                    customer.last_login
                                ).toLocaleString("en-IN")
                                : "Never logged in"
                        }
                    />

                    <DetailRow
                        label="Account Type"
                        value="Customer"
                    />

                    <DetailRow
                        label="Email"
                        value={customer.email}
                    />

                </div>

            </section>


            <section className="customer-detail-card">

                <h2>
                    <Calendar size={18}/>
                    Account Overview
                </h2>

                <p className="customer-info-text">
                    This section currently displays account
                    registration and authentication information.
                    Purchase history, total spending and owned
                    games will be connected when the STAM
                    Order and Game Library models are integrated.
                </p>

                <div className="customer-detail-actions">

                    <Link
                        to={`/admin/customers/${id}/manage`}
                        className="customer-primary-btn"
                    >
                        <Settings size={17}/>
                        Manage Customer
                    </Link>

                    <Link
                        to="/admin/customers"
                        className="customer-secondary-btn"
                    >
                        <ArrowLeft size={17}/>
                        Back to Customers
                    </Link>

                </div>

            </section>

        </div>

    );

}


function DetailRow({ label, value }) {

    return (

        <div className="customer-detail-row">

            <span>{label}</span>

            <strong>{value || "Not available"}</strong>

        </div>

    );

}


export default CustomerDetails;
