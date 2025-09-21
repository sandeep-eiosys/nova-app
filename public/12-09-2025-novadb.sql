--
-- PostgreSQL database dump
--

\restrict YNkx9F0lxPkUOojOExk13VD6PbFFx8TU3clFa264Lm4zjcxyey06Pmj8iPGDbAr

-- Dumped from database version 16.10 (Ubuntu 16.10-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.10 (Ubuntu 16.10-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: drizzle; Type: SCHEMA; Schema: -; Owner: eiosys_super_app
--

CREATE SCHEMA drizzle;


ALTER SCHEMA drizzle OWNER TO eiosys_super_app;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: __drizzle_migrations; Type: TABLE; Schema: drizzle; Owner: eiosys_super_app
--

CREATE TABLE drizzle.__drizzle_migrations (
    id integer NOT NULL,
    hash text NOT NULL,
    created_at bigint
);


ALTER TABLE drizzle.__drizzle_migrations OWNER TO eiosys_super_app;

--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE; Schema: drizzle; Owner: eiosys_super_app
--

CREATE SEQUENCE drizzle.__drizzle_migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNER TO eiosys_super_app;

--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: drizzle; Owner: eiosys_super_app
--

ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNED BY drizzle.__drizzle_migrations.id;


--
-- Name: business_calendar_settings; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.business_calendar_settings (
    id integer NOT NULL,
    working_hours_start character varying(5) DEFAULT '10:00'::character varying NOT NULL,
    working_hours_end character varying(5) DEFAULT '19:00'::character varying NOT NULL,
    working_days text[] DEFAULT '{1,2,3,4,5,6}'::text[] NOT NULL,
    off_saturdays character varying(10) DEFAULT '2nd-4th'::character varying NOT NULL,
    holidays text[] DEFAULT '{}'::text[],
    timezone character varying(50) DEFAULT 'Asia/Kolkata'::character varying,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.business_calendar_settings OWNER TO eiosys_super_app;

--
-- Name: business_calendar_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.business_calendar_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.business_calendar_settings_id_seq OWNER TO eiosys_super_app;

--
-- Name: business_calendar_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.business_calendar_settings_id_seq OWNED BY public.business_calendar_settings.id;


--
-- Name: clients; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.clients (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255),
    phone character varying(50),
    company character varying(255),
    address text,
    website character varying(255),
    gst character varying(50),
    notes text,
    status character varying(20) DEFAULT 'Active'::character varying,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.clients OWNER TO eiosys_super_app;

--
-- Name: clients_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.clients_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.clients_id_seq OWNER TO eiosys_super_app;

--
-- Name: clients_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.clients_id_seq OWNED BY public.clients.id;


--
-- Name: contacts; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.contacts (
    id integer NOT NULL,
    client_id integer,
    name character varying(255) NOT NULL,
    email character varying(255),
    phone character varying(50),
    "position" character varying(255),
    department character varying(255),
    is_primary boolean DEFAULT false,
    notes text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.contacts OWNER TO eiosys_super_app;

--
-- Name: contacts_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.contacts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.contacts_id_seq OWNER TO eiosys_super_app;

--
-- Name: contacts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.contacts_id_seq OWNED BY public.contacts.id;


--
-- Name: departments; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.departments (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.departments OWNER TO eiosys_super_app;

--
-- Name: departments_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.departments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.departments_id_seq OWNER TO eiosys_super_app;

--
-- Name: departments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.departments_id_seq OWNED BY public.departments.id;


--
-- Name: holidays; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.holidays (
    id integer NOT NULL,
    name text NOT NULL,
    date text NOT NULL,
    type text NOT NULL,
    year integer NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.holidays OWNER TO eiosys_super_app;

--
-- Name: holidays_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.holidays_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.holidays_id_seq OWNER TO eiosys_super_app;

--
-- Name: holidays_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.holidays_id_seq OWNED BY public.holidays.id;


--
-- Name: project_task_lists; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.project_task_lists (
    id integer NOT NULL,
    project_id integer NOT NULL,
    name text NOT NULL,
    description text,
    "order" integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.project_task_lists OWNER TO eiosys_super_app;

--
-- Name: project_task_lists_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.project_task_lists_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.project_task_lists_id_seq OWNER TO eiosys_super_app;

--
-- Name: project_task_lists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.project_task_lists_id_seq OWNED BY public.project_task_lists.id;


--
-- Name: projects; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.projects (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    status text DEFAULT 'active'::text,
    start_date timestamp without time zone DEFAULT now(),
    end_date timestamp without time zone,
    created_by integer NOT NULL,
    client_id integer,
    template_id integer,
    departments text[] DEFAULT '{}'::text[],
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.projects OWNER TO eiosys_super_app;

--
-- Name: projects_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.projects_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.projects_id_seq OWNER TO eiosys_super_app;

--
-- Name: projects_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.projects_id_seq OWNED BY public.projects.id;


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.sessions (
    id integer NOT NULL,
    user_id integer,
    token text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.sessions OWNER TO eiosys_super_app;

--
-- Name: sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.sessions_id_seq OWNER TO eiosys_super_app;

--
-- Name: sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.sessions_id_seq OWNED BY public.sessions.id;


--
-- Name: task_comments; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.task_comments (
    id integer NOT NULL,
    task_id integer NOT NULL,
    user_id integer NOT NULL,
    content text NOT NULL,
    is_carried_over boolean DEFAULT false,
    carried_from_task_id integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.task_comments OWNER TO eiosys_super_app;

--
-- Name: task_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.task_comments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.task_comments_id_seq OWNER TO eiosys_super_app;

--
-- Name: task_comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.task_comments_id_seq OWNED BY public.task_comments.id;


--
-- Name: task_lists; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.task_lists (
    id integer NOT NULL,
    template_id integer NOT NULL,
    name text NOT NULL,
    description text,
    "order" integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.task_lists OWNER TO eiosys_super_app;

--
-- Name: task_lists_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.task_lists_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.task_lists_id_seq OWNER TO eiosys_super_app;

--
-- Name: task_lists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.task_lists_id_seq OWNED BY public.task_lists.id;


--
-- Name: tasks; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.tasks (
    id integer NOT NULL,
    project_id integer NOT NULL,
    task_list_name text,
    project_task_list_id integer,
    title text NOT NULL,
    description text,
    assignee_id integer,
    status text DEFAULT 'todo'::text,
    priority text,
    start_date timestamp with time zone,
    due_date timestamp with time zone,
    scheduled_date timestamp with time zone,
    actual_start_date timestamp with time zone,
    completed_date timestamp with time zone,
    start_after integer DEFAULT 0,
    duration numeric(10,3) DEFAULT '1'::numeric,
    subtasks text[],
    attachments text[],
    is_recurring boolean DEFAULT false,
    recurrence_frequency text,
    recurrence_count integer,
    current_recurrence integer DEFAULT 1,
    parent_task_id integer,
    depends_on integer[],
    is_blocked boolean DEFAULT false,
    requires_completion_comment boolean DEFAULT false,
    recurrence_end_after integer,
    create_next_after_closing boolean DEFAULT false,
    retain_comments boolean DEFAULT false,
    retain_subtasks boolean DEFAULT false,
    business_settings json,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.tasks OWNER TO eiosys_super_app;

--
-- Name: tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.tasks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tasks_id_seq OWNER TO eiosys_super_app;

--
-- Name: tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.tasks_id_seq OWNED BY public.tasks.id;


--
-- Name: template_tasks; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.template_tasks (
    id integer NOT NULL,
    template_id integer NOT NULL,
    task_list_id integer,
    title text NOT NULL,
    description text,
    subtasks text[] DEFAULT '{}'::text[],
    attachments text[] DEFAULT '{}'::text[],
    default_assignee_id integer,
    start_after integer DEFAULT 0,
    duration numeric(10,3) DEFAULT '1'::numeric,
    priority text DEFAULT 'Medium'::text,
    recurrence text DEFAULT 'None'::text,
    recurrence_frequency integer DEFAULT 1,
    recurrence_end_after integer,
    retain_comments boolean DEFAULT false,
    retain_subtasks boolean DEFAULT false,
    create_next_after_closing boolean DEFAULT false,
    reminders text[] DEFAULT '{}'::text[],
    tags text[] DEFAULT '{}'::text[],
    requires_completion_comment boolean DEFAULT false,
    "order" integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.template_tasks OWNER TO eiosys_super_app;

--
-- Name: template_tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.template_tasks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.template_tasks_id_seq OWNER TO eiosys_super_app;

--
-- Name: template_tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.template_tasks_id_seq OWNED BY public.template_tasks.id;


--
-- Name: templates; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.templates (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    categories text[] DEFAULT '{}'::text[],
    created_by integer NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.templates OWNER TO eiosys_super_app;

--
-- Name: templates_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.templates_id_seq OWNER TO eiosys_super_app;

--
-- Name: templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.templates_id_seq OWNED BY public.templates.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: eiosys_super_app
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    profile_picture_url text,
    role text DEFAULT 'member'::text NOT NULL,
    departments text[] DEFAULT '{}'::text[],
    is_active boolean DEFAULT true NOT NULL,
    salary integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.users OWNER TO eiosys_super_app;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: eiosys_super_app
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO eiosys_super_app;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: eiosys_super_app
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: __drizzle_migrations id; Type: DEFAULT; Schema: drizzle; Owner: eiosys_super_app
--

ALTER TABLE ONLY drizzle.__drizzle_migrations ALTER COLUMN id SET DEFAULT nextval('drizzle.__drizzle_migrations_id_seq'::regclass);


--
-- Name: business_calendar_settings id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.business_calendar_settings ALTER COLUMN id SET DEFAULT nextval('public.business_calendar_settings_id_seq'::regclass);


--
-- Name: clients id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.clients ALTER COLUMN id SET DEFAULT nextval('public.clients_id_seq'::regclass);


--
-- Name: contacts id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.contacts ALTER COLUMN id SET DEFAULT nextval('public.contacts_id_seq'::regclass);


--
-- Name: departments id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.departments ALTER COLUMN id SET DEFAULT nextval('public.departments_id_seq'::regclass);


--
-- Name: holidays id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.holidays ALTER COLUMN id SET DEFAULT nextval('public.holidays_id_seq'::regclass);


--
-- Name: project_task_lists id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.project_task_lists ALTER COLUMN id SET DEFAULT nextval('public.project_task_lists_id_seq'::regclass);


--
-- Name: projects id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.projects ALTER COLUMN id SET DEFAULT nextval('public.projects_id_seq'::regclass);


--
-- Name: sessions id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.sessions ALTER COLUMN id SET DEFAULT nextval('public.sessions_id_seq'::regclass);


--
-- Name: task_comments id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.task_comments ALTER COLUMN id SET DEFAULT nextval('public.task_comments_id_seq'::regclass);


--
-- Name: task_lists id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.task_lists ALTER COLUMN id SET DEFAULT nextval('public.task_lists_id_seq'::regclass);


--
-- Name: tasks id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.tasks ALTER COLUMN id SET DEFAULT nextval('public.tasks_id_seq'::regclass);


--
-- Name: template_tasks id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.template_tasks ALTER COLUMN id SET DEFAULT nextval('public.template_tasks_id_seq'::regclass);


--
-- Name: templates id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.templates ALTER COLUMN id SET DEFAULT nextval('public.templates_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: __drizzle_migrations; Type: TABLE DATA; Schema: drizzle; Owner: eiosys_super_app
--

COPY drizzle.__drizzle_migrations (id, hash, created_at) FROM stdin;
1	8f3dc731321ebc07e914a1665ff5985fa5aa7470623079626586ca77788392ca	1756398575305
\.


--
-- Data for Name: business_calendar_settings; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.business_calendar_settings (id, working_hours_start, working_hours_end, working_days, off_saturdays, holidays, timezone, created_at, updated_at) FROM stdin;
1	10:00	19:00	{1,2,3,4,5,6}	2nd-4th	{}	Asia/Kolkata	2025-08-29 15:21:47.624749	2025-08-29 15:21:47.624749
\.


--
-- Data for Name: clients; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.clients (id, name, email, phone, company, address, website, gst, notes, status, created_at, updated_at) FROM stdin;
1	Alembic								Active	2025-08-29 15:36:36.10712	2025-08-29 15:36:36.10712
\.


--
-- Data for Name: contacts; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.contacts (id, client_id, name, email, phone, "position", department, is_primary, notes, created_at, updated_at) FROM stdin;
1	1	Hardik Patel				\N	f		2025-08-29 15:36:50.152431	2025-08-29 15:36:50.152431
\.


--
-- Data for Name: departments; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.departments (id, name, description, created_at) FROM stdin;
2	SEO	Search engine optimization team	2025-08-29 15:21:47.598463
3	Design	UI/UX design team	2025-08-29 15:21:47.598463
4	QA	Quality assurance team	2025-08-29 15:21:47.598463
1	Development	<p>Software development team</p>	2025-08-29 15:21:47.598463
\.


--
-- Data for Name: holidays; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.holidays (id, name, date, type, year, created_at, updated_at) FROM stdin;
1	New Year's Day	2025-01-01	mandatory	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
2	Makar Sankranti	2025-01-14	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
3	Republic Day	2025-01-26	mandatory	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
4	Chhatrapati Shivaji Maharaj Jayanti	2025-02-19	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
5	Maha Shivaratri	2025-02-26	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
6	Holi	2025-03-14	mandatory	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
7	Gudi Padwa	2025-03-30	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
8	Eid ul-Fitr	2025-03-31	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
9	Ram Navami	2025-04-06	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
10	Mahavir Jayanti	2025-04-10	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
11	Ambedkar Jayanti	2025-04-14	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
12	Good Friday	2025-04-18	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
13	Maharashtra Day	2025-05-01	mandatory	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
14	Buddha Purnima	2025-05-12	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
15	Bakri Eid/Eid ul-Adha	2025-06-07	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
16	Muharram	2025-07-06	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
17	Raksha Bandhan	2025-08-09	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
18	Independence Day	2025-08-15	mandatory	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
19	Janmashtami	2025-08-16	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
20	Ganesh Chaturthi	2025-08-27	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
23	Dussehra	2025-10-02	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
24	Gandhi Jayanti	2025-10-02	mandatory	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
25	Diwali	2025-10-20	mandatory	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
26	Guru Nanak Jayanti	2025-11-05	optional	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
27	Christmas Day	2025-12-25	mandatory	2025	2025-08-29 15:31:09.424183	2025-08-29 15:31:09.424183
\.


--
-- Data for Name: project_task_lists; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.project_task_lists (id, project_id, name, description, "order", created_at, updated_at) FROM stdin;
1	1	Recurring	\N	0	2025-08-29 15:37:05.74813	2025-08-29 15:37:05.74813
2	1	Regular	\N	0	2025-08-29 15:37:05.751706	2025-08-29 15:37:05.751706
3	8	LinkedIn	\N	0	2025-09-07 07:42:10.505447	2025-09-07 07:42:10.505447
\.


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.projects (id, name, description, status, start_date, end_date, created_by, client_id, template_id, departments, created_at, updated_at) FROM stdin;
1	Grow App		active	2025-08-29 00:00:00	\N	1	1	1	{}	2025-08-29 15:37:05.741681	2025-08-29 15:37:05.741681
2	Limelight Diamonds - SEO		active	2025-08-31 00:00:00	\N	2	\N	\N	{}	2025-08-31 07:22:49.101277	2025-08-31 07:22:49.101277
3	DG Training - SEO		active	2025-08-31 00:00:00	\N	2	\N	\N	{}	2025-08-31 07:28:01.597941	2025-08-31 07:28:01.597941
4	Sanitech Engineers - SEO		active	2025-08-31 00:00:00	\N	2	\N	\N	{}	2025-08-31 07:29:18.641368	2025-08-31 07:29:18.641368
5	Eiosys - SEO		active	2025-09-01 00:00:00	\N	2	\N	\N	{}	2025-09-01 03:53:14.473463	2025-09-01 03:53:14.473463
6	Big Imports - SEO		active	2025-09-02 00:00:00	\N	2	\N	\N	{SEO}	2025-09-02 08:50:05.779654	2025-09-02 08:50:05.779654
7	Instec India - SEO		active	2025-09-02 00:00:00	\N	2	\N	\N	{SEO}	2025-09-02 13:44:58.471645	2025-09-02 13:44:58.471645
8	Tech Weekly by Mubasshir	<p>A weekly series where I share insights on technology, enterprise workflows, and digital innovation. Covering real-world use cases, industry trends, and practical takeaways for business and tech leaders.</p>	active	2025-09-07 00:00:00	\N	1	\N	\N	{}	2025-09-07 07:41:44.648366	2025-09-07 07:41:44.648366
9	Bharat Flameproof - SEO		active	2025-09-08 00:00:00	\N	2	\N	\N	{SEO}	2025-09-08 05:05:03.787524	2025-09-08 05:05:03.787524
10	Exceed Insurance		active	2025-09-09 00:00:00	\N	5	\N	\N	{}	2025-09-09 04:41:00.404302	2025-09-09 04:41:00.404302
11	Patvin 		active	2025-09-09 00:00:00	\N	5	\N	\N	{}	2025-09-09 04:42:06.010206	2025-09-09 04:42:06.010206
12	Beemet		active	2025-09-09 00:00:00	\N	5	\N	\N	{}	2025-09-09 04:42:39.120447	2025-09-09 04:42:39.120447
13	Reality Tours and Travel 		active	2025-09-10 00:00:00	\N	8	\N	\N	{}	2025-09-10 08:18:32.58257	2025-09-10 08:18:32.58257
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.sessions (id, user_id, token, expires_at, created_at) FROM stdin;
1	1	073d0f815eb59766351908c2e633e33f005c8c82526b65495b0e661bc458c81c	2025-08-30 15:22:01.276	2025-08-29 15:22:01.277366
2	1	8c6101484dba375bae3ebc7e203fad7a38c97144f5ff5554bbec64389516f782	2025-08-30 15:30:24.29	2025-08-29 15:30:24.292659
6	2	0650d86c2c5266fb01bbdaabe0c527f7a062bbb1b48da33a459109021e46694e	2025-09-01 07:22:31.934	2025-08-31 07:22:31.935184
14	6	d1661af7a6cf74564fe1d31885e9761090baa729ba14f073b2cf79abb787372d	2025-09-03 04:15:43.986	2025-09-02 04:15:43.98739
20	3	52780909863edfa6bf4255eeb842b666168721fff3d64e156676b86e82576cd3	2025-09-04 02:09:03.798	2025-09-03 02:09:03.798808
23	6	ea0a83ab59c6cba0026c888974bbfb203df4fad0190401c82be24bc8d7ba5e22	2025-09-04 11:37:43.566	2025-09-03 11:37:43.566756
30	7	0f674a61810ebe5dad3f865288fcaec89b46c9e319bf880fb1502de92e4c1c30	2025-09-06 08:28:52.489	2025-09-05 08:28:52.490012
36	7	3b0c501a0ae260fbb4963728ef8dc1fe6e643e1381c800fee5c7fc47c3fe192e	2025-09-07 07:26:27.561	2025-09-06 07:26:27.562436
39	2	b2b2ca0f38afb66d202544f64f8078e55dc97ba0fe405f12db57a7d69bf1b926	2025-09-08 08:00:29.481	2025-09-07 08:00:29.48216
40	4	4661e4dbcc7efdfaa25cc8c192dd5e876cb8be8ff19918257c6dd6f9023b1e10	2025-09-08 12:31:27.127	2025-09-07 12:31:27.128511
42	5	190ed8cc283085efdb964875ccbe687b3b139eb2bb2056e9335cdcdac786caa5	2025-09-09 04:57:05.244	2025-09-08 04:57:05.245474
47	6	292762d2c38041f4d8c37ff911d04e7ce048c2c9bed037fe4baab29412ce40cd	2025-09-10 16:57:50.832	2025-09-09 16:57:50.83258
48	5	7920c99fa37b63d852fc4f0f31711c43c23b901b9886dbb1278b2d81125d0589	2025-09-10 18:08:05.218	2025-09-09 18:08:05.219121
49	2	ec2efbd9bf5ed4e01dfe05403602a76ee0dda41712df6629be761d41c7355772	2025-09-11 06:10:17.492	2025-09-10 06:10:17.492589
83	1	3de8475b9de3d5b01f2e754ae543e8f62499d90c39cab26da22bff35887de1b7	2025-09-11 08:14:47.57	2025-09-10 08:14:47.570777
84	1	62b2173371d40072c03f93fce765e28df5c7a9f375cf6f09de934e182f0a0c65	2025-09-12 04:34:20.402	2025-09-11 04:34:20.40273
85	2	29f7652b225679405cd7e87ed85a953f36b0ab78c963e6b8592280ca3353b20c	2025-09-12 04:38:45.406	2025-09-11 04:38:45.407188
86	5	eac638068efd329b0afe144c4bfbebc012da88b46014a8543066dcec0e9a65d4	2025-09-12 07:04:50.936	2025-09-11 07:04:50.936712
119	5	c8f03b5cac28b80c7ba4cfe790cd606f6eb171069a0aaf639440e5bf522ad487	2025-09-12 15:37:52.51	2025-09-11 15:37:52.548237
152	5	662b3855afca639d0351473131a25b6e1f6ce9a09c78385cc42355d6627b1c80	2025-09-12 15:44:01.399	2025-09-11 15:44:01.400022
155	6	0e27af7fc98d4c912188431073f23405e15caed068e0ed35cbb7a5aa05918095	2025-09-12 19:47:46.251	2025-09-11 19:47:46.251657
156	8	916f6723c64d06dfb80cb541585e51be9ad793c3a317da67875e20c402105e29	2025-09-13 04:41:14.462	2025-09-12 04:41:14.462766
157	1	ef12e7bd65280b9b7740e2d505907c663ad7f29e9624e935515a2c877e155a3a	2025-09-13 06:14:31.687	2025-09-12 06:14:31.690149
158	3	b0c3207be1342a8288789118009b502a19b5b68bab599a8d739a9405119d97c1	2025-09-13 09:44:27.075	2025-09-12 09:44:27.076177
\.


--
-- Data for Name: task_comments; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.task_comments (id, task_id, user_id, content, is_carried_over, carried_from_task_id, created_at, updated_at) FROM stdin;
1	1	1	test	f	\N	2025-08-30 04:38:02.049792	2025-08-30 04:38:02.049792
2	20	7	https://docs.google.com/document/d/1BkYrLRVm2vnDdyEMaGBDP0Y7KUTsoAfyfnCMyGqymOE/edit?usp=sharing	f	\N	2025-09-04 04:04:41.356274	2025-09-04 04:04:41.356274
3	12	7	https://docs.google.com/document/d/19u2XFe_ApH5yYWJXEHsv5OfUURWQ0MONFbuXDKnGCpU/edit?usp=sharing	f	\N	2025-09-04 04:05:05.026926	2025-09-04 04:05:05.026926
4	22	7	https://docs.google.com/document/d/1YsIqJezUazUYLVDtTfSJcAI1WJTs9DIu9WkKv_cT4tQ/edit?usp=sharing	f	\N	2025-09-04 04:30:13.668921	2025-09-04 04:30:13.668921
5	18	7	https://docs.google.com/spreadsheets/d/1KIRQymMTObHq2Esnjl4VanCbBUzRWFpsckS_RkAuhl8/edit?usp=sharing\n\nLimelight yt backlinks	f	\N	2025-09-05 01:57:46.932952	2025-09-05 01:57:46.932952
6	53	1	https://www.linkedin.com/posts/mubasshirpawle_custom-crm-development-company-in-mumbai-activity-7370681096843370496-twoO?utm_source=share&utm_medium=member_desktop&rcm=ACoAAARxbjkByNPr-gipS2I5ModhjVUcmFmAtZI	f	\N	2025-09-08 04:58:12.968662	2025-09-08 04:58:12.968662
7	42	2	https://www.dgtrainingland.ae/aeo-geo-optimization/	f	\N	2025-09-08 05:33:05.627876	2025-09-08 05:33:05.627876
8	43	5	The TL;DR section has been shared with Nikki.	f	\N	2025-09-09 18:10:49.663651	2025-09-09 18:10:49.663651
\.


--
-- Data for Name: task_lists; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.task_lists (id, template_id, name, description, "order", created_at, updated_at) FROM stdin;
2	1	Recurring	\N	1	2025-08-29 15:32:31.162842	2025-08-29 15:32:31.162842
1	1	Regular	\N	0	2025-08-29 15:32:12.239843	2025-08-29 15:32:12.239843
\.


--
-- Data for Name: tasks; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.tasks (id, project_id, task_list_name, project_task_list_id, title, description, assignee_id, status, priority, start_date, due_date, scheduled_date, actual_start_date, completed_date, start_after, duration, subtasks, attachments, is_recurring, recurrence_frequency, recurrence_count, current_recurrence, parent_task_id, depends_on, is_blocked, requires_completion_comment, recurrence_end_after, create_next_after_closing, retain_comments, retain_subtasks, business_settings, created_at, updated_at) FROM stdin;
2	1	\N	1	Repeat me after completion		\N	todo	Medium	\N	\N	\N	\N	\N	0	1.000	{subtask1,subtask2}	\N	t	daily	5	1	\N	\N	f	f	5	t	f	t	\N	2025-08-29 15:37:05.75964	2025-08-29 15:37:05.75964
3	1	\N	1	Repeat for 7 days		\N	todo	Medium	\N	\N	\N	\N	\N	0	1.000	{}	\N	t	daily	7	1	\N	\N	f	f	7	f	t	f	\N	2025-08-29 15:37:05.761752	2025-08-29 15:37:05.761752
4	1	\N	2	One time task but no compulsion		\N	todo	Medium	\N	\N	\N	\N	\N	0	1.000	{}	\N	f	\N	\N	1	\N	\N	f	f	\N	f	f	f	\N	2025-08-29 15:37:05.764021	2025-08-29 15:37:05.764021
1	1	\N	2	Completion mandatory		1	in_progress	Medium	2025-08-30 04:38:13+00	\N	\N	2025-08-30 04:38:14.072+00	\N	0	1.000	{}	{}	f	\N	\N	1	\N	\N	f	t	\N	f	f	f	\N	2025-08-29 15:37:05.754987	2025-08-30 04:38:14.072
6	2	General Tasks	\N	FAQs live on Limelight homepage with search console reindexing		5	completed	High	\N	\N	\N	2025-09-01 10:07:16.323+00	2025-09-01 10:07:16.323+00	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-08-31 07:25:54.728822	2025-09-01 10:07:16.325
11	3	General Tasks	\N	Review the blog written by Sanskar on Prompt Engineering and plan its release	<p>https://docs.google.com/document/d/1cE7LTT6AfeZ3Srd4wUFH_9BaLR9OZbqahvi0n0S-ptk/edit?tab=t.0#heading=h.xqpg3lip22sh</p><p><br></p><p><br></p><p>Check the Ai content on it and if all sections and backlinks are proper.</p>	5	completed	Medium	\N	\N	\N	2025-09-03 17:16:06.131+00	2025-09-03 17:16:06.131+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-01 03:59:31.231596	2025-09-03 17:16:06.131
8	4	General Tasks	\N	Membrane system page new content live	<p>We wrote the add-on content on different type of membrane systems. Take approval from Dr Parin and then get it live and submit for reindexing too</p>	6	completed	Medium	\N	\N	\N	2025-09-08 15:46:07.382+00	2025-09-08 15:46:07.382+00	0	\N	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-08-31 07:30:17.497713	2025-09-08 15:46:07.383
16	4	General Tasks	\N	Create and send monthly performance report	<p>https://docs.google.com/spreadsheets/d/1HeneuGog808qb3PKVrxJzCbdWAXBF1dPQkIGFcySOLc/edit?usp=sharing</p>	6	completed	Medium	\N	\N	\N	2025-09-01 19:17:12.922+00	2025-09-02 04:16:11.251+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-01 06:10:30.213965	2025-09-02 04:17:06.549
7	2	General Tasks	\N	Add website and social links on the Youtube channel		5	in_progress	High	\N	\N	\N	2025-09-03 10:43:43.085+00	\N	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-08-31 07:26:24.957986	2025-09-03 10:43:43.085
5	2	General Tasks	\N	Answer reviews received on GMB profiles		5	completed	Medium	\N	\N	\N	2025-09-01 15:12:35.22+00	2025-09-03 17:15:56.398+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-08-31 07:24:41.453298	2025-09-03 17:15:56.399
12	5	General Tasks	\N	Write blog on Python v/s Node		7	in_progress	Low	\N	\N	\N	2025-09-04 03:58:39.592+00	\N	0	3.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-01 04:00:51.492161	2025-09-04 03:58:39.592
17	2	General Tasks	\N	Compare the content gaps in Fiona, JewelBox and Giva	<ol><li>Help me understand the gap in category, sub-category and blog pages</li><li>We will propose this to LL team and take it in upcoming months blog pieces</li></ol>	5	completed	High	\N	\N	\N	2025-09-02 14:06:40.002+00	2025-09-04 11:18:35.167+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-02 04:39:21.522932	2025-09-04 11:18:35.169
13	4	General Tasks	\N	Get backlink and/or canonical set on the Nielsen website	Pending from client side, they are revamping their website and removed Sanitech details. \nThey will look into this an then will give backlinks to Sanitech\n\n1. Had call with Parth - We will give him short paragraph about Sanitech along with link and the page where he can add it on the website.	6	todo	High	\N	\N	\N	\N	\N	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-01 04:13:21.355743	2025-09-11 05:04:00.701
14	4	General Tasks	\N	Get video from Dr Parin on popular topics	Pending from client side	6	todo	Medium	\N	\N	\N	\N	\N	0	3.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-01 04:13:49.070305	2025-09-11 05:04:16.248
15	4	General Tasks	\N	Get review added on Sanitech GMB from their team	Shared Content with client but review is pending from client so I submitted review	6	completed	Medium	\N	\N	\N	2025-09-08 16:51:32.639+00	2025-09-08 16:51:32.639+00	2	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	t	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-01 04:14:53.691164	2025-09-08 16:51:32.64
21	4	General Tasks	\N	Add infographs for blogs of Sanitech	<p>Use Napkin.ai tool</p>	6	completed	Medium	\N	\N	\N	2025-09-08 16:25:00.347+00	2025-09-08 16:25:00.347+00	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-02 04:59:22.819061	2025-09-08 16:25:00.347
9	3	General Tasks	\N	Add new courses in footer section	<p>Add power bi, ai course and cybersecurity course in the footer section of the website</p>	5	completed	Medium	\N	\N	\N	2025-09-01 15:12:54.525+00	2025-09-02 06:30:20.41+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-08-31 07:38:18.201981	2025-09-02 06:30:20.41
25	7	General Tasks	\N	All pages meta title and description change		6	completed	High	\N	\N	\N	2025-09-09 04:49:08.999+00	2025-09-09 04:49:08.999+00	0	3.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-03 04:44:50.206241	2025-09-09 04:49:09
18	2	General Tasks	\N	YouTube videos backlink	<ol><li>Identify YouTube videos that don't have backlinks and share the recommendations with the LL team in a spreadsheet with video URL as one column and links &amp; content to be added as the second column</li></ol>	7	in_progress	Medium	\N	\N	\N	2025-09-05 00:59:12.159+00	\N	0	3.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-02 04:42:13.191835	2025-09-05 00:59:12.159
28	6	General Tasks	\N	Change description on left footer section	<p>Include phrase - corporate gifting company in Mumbai &amp; India</p><p><br></p><p><strong>Current phrase in description: Big Impex is a top supplier of corporate gifts in Mumbai and across India, offering customized corporate gifting solutions for every category, industry, and occasion.&nbsp;</strong></p>	6	completed	Medium	\N	\N	\N	2025-09-03 12:20:55.843+00	2025-09-03 12:20:55.843+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-03 04:51:27.517172	2025-09-03 12:21:43.22
59	3	General Tasks	\N	Do keyword and content gap analysis using SEMRush		5	completed	Medium	2025-09-08 05:35:14.634+00	2025-09-08 05:35:14.634+00	\N	2025-09-08 18:12:50.231+00	2025-09-09 18:08:46.543+00	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-08 05:35:14.635671	2025-09-09 18:08:46.544
19	3	General Tasks	\N	Release prompt engineering blog on Medium		5	completed	Medium	\N	\N	\N	2025-09-03 14:46:31.851+00	2025-09-03 14:46:31.851+00	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-02 04:47:48.813096	2025-09-03 14:46:31.851
20	5	General Tasks	\N	Write AEO and GEO blog for Eiosys		7	in_progress	Medium	\N	\N	\N	2025-09-04 03:58:43.603+00	\N	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-02 04:48:25.421655	2025-09-04 03:58:43.603
29	3	General Tasks	\N	Change the ratings and count on all collection and course pages	<p>Ensure it is between 4.71 - 4.98 and the number of reviews not increasing by 10. Let it be different number </p>	5	completed	Medium	\N	\N	\N	2025-09-03 13:10:36.764+00	2025-09-04 12:40:55.946+00	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-03 09:57:51.790491	2025-09-04 12:40:55.948
22	5	General Tasks	\N	Add infographs for 3 blogs	1. Add alt tags when adding to site\n2. Submit those blogs for reindexing	7	in_progress	Medium	\N	\N	\N	2025-09-04 04:30:07.946+00	\N	0	4.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-02 05:00:10.824797	2025-09-06 04:41:29.605
58	3	General Tasks	\N	Add infographics of last 5 blogs	<p>Use Napkin.ai tool</p><p><br></p><p><br></p>	5	completed	Medium	2025-09-08 05:32:34.345+00	2025-09-08 05:32:34.345+00	\N	2025-09-08 18:12:44.48+00	2025-09-08 18:12:44.48+00	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-08 05:32:34.34663	2025-09-08 18:12:44.481
69	3	General Tasks	\N	Find Blog Topics for DG Training	<p>Find blog topics for DG training, as per the keyword gap report.</p>	5	completed	Medium	\N	2025-09-11 18:16:00+00	\N	2025-09-11 15:47:35.197+00	2025-09-11 15:47:51.111+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 18:16:09.665743	2025-09-11 15:47:51.15
23	6	General Tasks	\N	Update Diwali banner image on homepage	<p>Give a backlink to the webpage - https://www.bigimpex.com/occasion/diwali-gift</p><p><br></p><p>Linked to https://www.bigimpex.com/occasion/diwali-gift and Alt text done.</p><p><br></p><p>The mobile version banner is pending from the client side.</p>	6	completed	High	\N	\N	\N	2025-09-03 12:21:54.956+00	2025-09-09 04:52:34.014+00	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-02 08:57:59.060323	2025-09-09 04:52:34.015
27	7	General Tasks	\N	Change description on left footer section	<p>Before: Set up in the year 2014, Instec India has established itself as a prominent organization in this competitive industry</p><p><br></p><p>After (current): Founded in 2014, Instec India is a trusted manufacturer and supplier of Door Interlocking Systems, Access Control Systems, Electromagnetic Door Locks, Digital Pressure Gauges, Flameproof (FLP) Products, and Industrial Enclosures in Mumbai, and India.&nbsp;</p>	6	completed	Medium	\N	\N	\N	2025-09-03 12:02:29.106+00	2025-09-03 12:02:29.106+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-03 04:50:26.633954	2025-09-03 12:04:31.717
33	7	General Tasks	\N	Add author bios in the blogs	<p>Finalise description of Mr. Sharad and add it in all the blogs. Ask if he has a Linkedin profile and we can give it's icon (with link) with author bio. This will help in EEAT</p><p><br></p><p><br></p>	6	completed	Medium	\N	\N	\N	2025-09-08 15:44:02.963+00	2025-09-09 11:53:59.577+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-04 04:46:44.964327	2025-09-09 11:53:59.578
34	7	General Tasks	\N	Check number of indexed pages	<p>As of 4th September there were 18 pages on google using site: operator</p><p><br></p><p>We submitted multiple sitempas on 4th September during standup</p>	6	todo	Medium	\N	\N	\N	\N	\N	0	6.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-04 04:48:38.895061	2025-09-04 04:48:38.895061
40	1	General Tasks	\N	1 hour task		\N	todo	High	\N	\N	\N	\N	\N	0	0.125	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-04 05:19:10.558525	2025-09-04 05:19:10.558525
41	1	General Tasks	\N	Test Due		\N	todo	Medium	\N	\N	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-04 17:14:14.453288	2025-09-04 17:14:14.453288
39	1	General Tasks	\N	test 1 day		1	todo	Medium	\N	\N	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-04 05:18:06.147266	2025-09-04 05:18:06.147266
42	3	General Tasks	\N	Aeo vs geo blog		2	completed	Medium	2025-09-01 08:41:00+00	2025-09-06 08:41:00+00	\N	2025-09-08 05:33:42.249+00	2025-09-08 05:33:42.249+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	t	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-05 08:41:23.837071	2025-09-08 05:33:42.251
45	5	General Tasks	\N	Release carousel for Python and Node.js		7	in_progress	Medium	2025-09-12 04:33:00+00	\N	\N	2025-09-06 19:00:46.023+00	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-06 04:33:25.604738	2025-09-06 19:00:46.023
44	2	General Tasks	\N	Share Limelight keyword gap sheet in the group.	<p>Share the keyword gap sheet for Limelight, created using SEMrush</p>	5	on_hold	Medium	2025-09-08 05:55:00+00	2025-09-09 05:55:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-05 14:56:28.001837	2025-09-08 07:56:33.23
26	7	General Tasks	\N	Identify missing product images and take from Bhushan	<p>Create spreadsheet with the URLs of the products for their reference. Take photos on Google Drive</p><p><br></p><p>https://docs.google.com/spreadsheets/d/1xP1nRxYBJvlUD4_FAZHhvNi3RG7LyqKhxPOwNIot1Fk/edit?usp=sharing</p><p><br></p>\n\nAdded Images, but few images pending from client side	6	in_progress	Medium	\N	\N	\N	2025-09-03 13:51:22.684+00	\N	0	7.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-03 04:47:53.515367	2025-09-08 15:43:52.664
43	2	General Tasks	\N	Share the TL;DR Sections for blogs in the Group.	<p>Write the TL;DR sections for Limelight blogs and share them in the group for approval.</p>	5	completed	Low	2025-09-06 14:51:00+00	2025-09-09 14:51:00+00	\N	2025-09-09 18:11:02.377+00	2025-09-09 18:11:02.377+00	0	3.000	{}	{}	f	1	\N	1	\N	\N	f	t	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-05 14:52:14.393752	2025-09-09 18:11:02.379
35	4	General Tasks	\N	Make changes in author bio of everyone and add their degrees	<ol><li>Add link to their LinkedIn handle</li><li>Add their degree in the bios as well</li></ol><p><br></p><p>Submit all 3 blogs for reindexing</p>	6	completed	Medium	\N	\N	\N	2025-09-08 15:48:14.472+00	2025-09-08 15:48:14.472+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-04 04:56:29.636042	2025-09-08 15:48:14.472
48	5	General Tasks	\N	Review following blogs and suggest changes	<ol><li>https://www.eiosys.com/blog/live-chat-software-for-websites/</li><li>https://www.eiosys.com/blog/9-best-apps-for-reading-books/</li><li>https://www.eiosys.com/blog/why-use-wordpress-to-build-a-website/</li><li>https://www.eiosys.com/blog/understanding-seo-for-medical-practices/</li></ol>	7	todo	Medium	2025-09-06 04:45:53.512+00	2025-09-07 04:45:53.512+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-06 04:45:53.514038	2025-09-06 04:47:13.597
49	5	General Tasks	\N	Submit GMB review from personal profile	<ol><li>Big Impex</li><li>Eiosys - 3</li><li>Sanitech</li><li>Patvin</li><li>Bharat Flameproof</li><li>Instec India</li></ol>	6	completed	Medium	2025-09-06 04:55:10.395+00	2025-09-07 04:55:10.395+00	\N	2025-09-09 04:53:00.643+00	2025-09-09 04:53:00.643+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-06 04:55:10.396066	2025-09-09 04:53:00.644
46	5	General Tasks	\N	GMB posts on infographics for blog approved (1/5)	<p>1. Submit for image backlink sites too</p>	6	completed	Medium	2025-09-06 04:40:09.799+00	2025-09-07 04:40:09.799+00	\N	2025-09-09 04:52:52.931+00	2025-09-09 04:52:52.931+00	0	1.000	{}	{}	t	1	5	1	\N	\N	f	f	5	t	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-06 04:40:09.801008	2025-09-09 04:52:52.932
36	3	General Tasks	\N	Review the AEO and GEO blog and plan its release	<p>Review it independently and share feedback with Sanskar</p>	5	completed	Medium	\N	\N	\N	2025-09-06 14:08:17.678+00	2025-09-06 14:08:17.678+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-04 05:01:19.06167	2025-09-06 14:08:17.682
47	5	General Tasks	\N	Add infographics for next 5 blogs	<ol><li>Enter alt tags</li><li>Submit for reindexing</li></ol>	7	completed	Medium	2025-09-06 04:42:26.772+00	2025-09-07 04:42:26.772+00	\N	2025-09-06 07:27:13.771+00	2025-09-06 19:00:55.409+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-06 04:42:26.773429	2025-09-06 19:00:55.41
54	8		\N	Weekly LinkedIn Post (2/52)	This week, I had the privilege of being published in MidDay with my [https://www.mid-day.com/buzzfeed/article/how-mobile-apps-bridge-gaps-in-erp-and-crm-7264] article titled “Why Mobile Apps Are Becoming the Missing Link in Enterprise Workflows.” \n\nFor years, ERP and CRM systems have been the backbone of enterprises. They bring structure to finance, sales, and operations. However, they often leave gaps when businesses need to manage unique or fast-changing workflows.\n\nMobile apps are now filling these gaps. They are not side projects anymore but critical tools that help organizations adapt quickly.\n\nExamples from different industries highlight this shift:\n\nPharma companies are using workflow apps to log field activity and ensure compliance.\n\nRetailers are adopting dealer management apps to improve visibility across distribution networks.\n\nJewellery brands are using apps at exhibitions to capture leads and manage orders in real time.\n\nFMCG companies are building independent apps to connect directly with customers and strengthen loyalty.\n\nThese solutions do not replace ERP or CRM. They extend their capabilities and provide flexibility where it matters most. The outcome for businesses is faster response to change, fewer manual processes, better data, and stronger engagement with customers and partners.\n\nI believe enterprises that embrace workflow-focused apps will gain a real competitive advantage in the years ahead.\n\nYou can read the full article here: [https://www.mid-day.com/buzzfeed/article/how-mobile-apps-bridge-gaps-in-erp-and-crm-7264]\n\nYou can also explore how we at Eiosys design workflow-driven mobile apps for enterprises: [insert link]	1	todo	Medium	\N	2025-09-07 07:43:42.313+00	\N	\N	\N	0	0.000	\N	\N	t	1	52	2	53	\N	f	t	52	t	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-08 04:58:23.761578	2025-09-08 04:58:23.761578
50	5	General Tasks	\N	Add JustDial review	<ol><li>Instec India</li><li>Bharat Flameproof</li><li>Eiosys</li><li>Big Impex</li></ol>	6	completed	Medium	2025-09-06 04:58:02.635+00	2025-09-10 04:58:02.635+00	\N	2025-09-08 05:03:01.596+00	2025-09-08 05:03:01.596+00	0	4.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-06 04:58:02.636976	2025-09-08 05:03:01.598
53	8		\N	Weekly LinkedIn Post (1/52)	<p>This week, I had the privilege of being published in MidDay with my [https://www.mid-day.com/buzzfeed/article/how-mobile-apps-bridge-gaps-in-erp-and-crm-7264] article titled “Why Mobile Apps Are Becoming the Missing Link in Enterprise Workflows.” For years, ERP and CRM systems have been the backbone of enterprises. They bring structure to finance, sales, and operations. However, they often leave gaps when businesses need to manage unique or fast-changing workflows. Mobile apps are now filling these gaps. They are not side projects anymore but critical tools that help organizations adapt quickly. Examples from different industries highlight this shift: Pharma companies are using workflow apps to log field activity and ensure compliance. Retailers are adopting dealer management apps to improve visibility across distribution networks. Jewellery brands are using apps at exhibitions to capture leads and manage orders in real time. FMCG companies are building independent apps to connect directly with customers and strengthen loyalty. These solutions do not replace ERP or CRM. They extend their capabilities and provide flexibility where it matters most. The outcome for businesses is faster response to change, fewer manual processes, better data, and stronger engagement with customers and partners. I believe enterprises that embrace workflow-focused apps will gain a real competitive advantage in the years ahead. You can read the full article here: [https://www.mid-day.com/buzzfeed/article/how-mobile-apps-bridge-gaps-in-erp-and-crm-7264] You can also explore how we at Eiosys design workflow-driven mobile apps for enterprises: [insert link]</p>	1	completed	Medium	2025-09-07 07:43:42.313+00	2025-09-07 07:43:42.313+00	\N	2025-09-07 07:43:53.055+00	2025-09-08 04:58:23.752+00	0	0.000	{}	{}	t	1	52	1	\N	\N	f	t	52	t	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-07 07:43:42.3165	2025-09-08 04:59:05.337
51	7	General Tasks	\N	Add infographics in these 2 blogs	<p>https://instec-india.com/blog/integrating-electromagnetic-door-locks-access-control-systems</p><p>https://instec-india.com/blog/wall-mounted-vs-flush-mounted-switch-sockets-pros-cons</p><p><br></p><p>Submit for indexing on image sites and GMB</p>	6	completed	Medium	2025-09-06 05:04:23.622+00	2025-09-08 05:04:23.622+00	\N	2025-09-08 05:10:08.628+00	2025-09-08 05:10:08.628+00	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-06 05:04:23.623623	2025-09-08 05:10:08.629
10	5	General Tasks	\N	Website redesign service changes	<ol><li>Change meta title and bring main keyword in front</li><li>Bold the target keyword in the first paragraph</li><li>Give a backlink from the webpage - https://www.eiosys.com/blog/website-redesign-checklist-2025/. On this page remove backlink from get in touch with us from the bottom. It takes to the contact page</li><li>Give a backlink from this case study webpage - https://www.eiosys.com/portfolio/zoctech/</li></ol>	6	completed	High	\N	\N	\N	2025-09-08 05:24:12.544+00	2025-09-08 05:24:12.544+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-01 03:56:54.579615	2025-09-08 05:24:12.545
56	6	General Tasks	\N	Confirm access of the Big Impex just dial account	<ol><li>Check SEO email id for the acces of JustDial account </li><li>If not claim it using your email id</li></ol>\nUpdate: Aditya will share credentials, he said they have the access	6	in_progress	Medium	2025-09-08 05:04:08.102+00	2025-09-08 05:04:08.102+00	\N	2025-09-09 05:32:45.447+00	\N	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-08 05:04:08.104429	2025-09-09 05:32:45.447
57	9	General Tasks	\N	Confirm access of the Just Dial account	<ol><li>Confirm through the seo email id</li><li>If not claim the access</li></ol>\n\nUpdate: They claimed it with their phone number, and when I tried to add the email ID - bharatflameproof.seo@gmail.com,  to have access, it sent a link to their number - +91 81080 32323, for confirmation, but he didn't receive it, so we will try tomorrow. 	6	in_progress	Medium	2025-09-08 05:05:35.978+00	2025-09-08 05:05:35.978+00	\N	2025-09-09 11:52:00.024+00	\N	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-08 05:05:35.978999	2025-09-09 11:53:30.706
52	2	General Tasks	\N	Following things to communicate to Limelight team members	<ol><li>\n\nNikki:\n\nShare author bios with images and social profile backlinks of directors and top personnel</li><li>October blog topics - it will be based on the gaps study that we did based Jewelbox, Aukera and Fiona</li></ol>\n\nAdvait:\n\n1. Seperate store pages - updated in site audit too\n2. The carat pages for key categories - so that we can add meta titles and descriptions	5	in_progress	Medium	2025-09-08 05:10:00+00	\N	\N	2025-09-08 07:56:43.447+00	2025-09-08 07:56:43.447+00	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-06 05:10:09.915319	2025-09-08 10:03:08.055
67	5	General Tasks	\N	Sitemap resubmitted	<p>Few old pages were not indexed, so I reindexed and resubmitted each sitemap</p><p><br></p><ol><li>https://www.eiosys.com/category-sitemap.xml</li><li>https://www.eiosys.com/portfolio_category-sitemap.xml</li><li>https://www.eiosys.com/portfolio-sitemap.xml\t</li><li>https://www.eiosys.com/post-sitemap.xml</li><li>https://www.eiosys.com/page-sitemap.xml\t</li><li>https://www.eiosys.com/sitemap_index.xml</li></ol>	6	completed	Medium	2025-09-09 08:57:00+00	\N	\N	2025-09-09 08:57:53.192+00	2025-09-09 08:57:53.192+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 08:57:43.083617	2025-09-09 08:57:53.193
24	4	General Tasks	\N	Refine the keywords that we have kept for rank tracking	<ol><li>Add nanofiltration membrane system in india, nanofiltration system in india - because they have better ranking than simply posting nanofiltration membrane system. Our ranking is better i.e top 10 for it rather and hence beneficial for our next updates</li></ol>\n\nAdded - "Nanofiltration System in India" and "nanofiltration system in India.	6	completed	Medium	\N	\N	\N	2025-09-09 04:53:47.301+00	2025-09-09 04:53:47.301+00	1	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-02 13:58:50.629626	2025-09-09 04:53:47.303
61	2	General Tasks	\N	Create Quora accounts		5	completed	Medium	\N	2025-09-10 04:37:00+00	\N	2025-09-09 18:08:20.074+00	2025-09-09 18:08:20.074+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 04:37:42.402466	2025-09-09 18:08:20.075
66	5	General Tasks	\N	GMB posts on infographics for blog approved (2/5)	<p>1. Submit for image backlink sites too</p>\n\nGMB post submitted in Eiosys-3 accounts	6	todo	Medium	\N	2025-09-07 04:40:09.799+00	\N	\N	\N	0	1.000	{}	{}	t	1	5	2	46	\N	f	f	5	t	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 04:52:52.937048	2025-09-09 09:23:21.949
60	5	General Tasks	\N	Change the ratings and count on all services and solution pages	Shared new ratings and count\nUpdate: done changes and it will reflect within a week in SERP.\n\nhttps://docs.google.com/spreadsheets/d/1g9ieJYXbowIOZZAdHFNTQEHwYIMqe5W0ejo2PoX-eUk/edit?usp=sharing	6	completed	Medium	2025-09-09 11:08:35.896+00	2025-09-09 11:08:35.896+00	\N	2025-09-09 09:25:05.417+00	2025-09-09 13:32:31.668+00	1	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-08 11:08:35.89762	2025-09-09 13:32:31.668
30	5	General Tasks	\N	Release SEO service page new content	Check Monil's email content and start integrating, submit for reindexing and do GMB post\n\nShortlist new FAQs and write their rough answers in own words. Refer SERP directly. We need 5 FAQs in it\n\nGive backlink to local SEO, AEO page and in future GEO page\n\n\nUpdate: Added page and suggested changes, few changes are remaining from developer side 	6	in_progress	Medium	\N	\N	\N	2025-09-08 15:45:04.567+00	\N	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-03 10:57:27.72945	2025-09-09 13:27:51.476
62	3	General Tasks	\N	Create Quora Accounts		5	completed	Medium	\N	2025-09-10 04:39:00+00	\N	2025-09-09 18:08:25.536+00	2025-09-09 18:08:25.536+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 04:39:20.416057	2025-09-09 18:08:25.538
63	12	General Tasks	\N	Create Quora accounts		5	completed	Medium	\N	2025-09-10 04:43:00+00	\N	2025-09-09 18:08:28.979+00	2025-09-09 18:08:28.979+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 04:43:34.540981	2025-09-09 18:08:28.981
64	10	General Tasks	\N	Create Quora Accounts		5	completed	Medium	\N	2025-09-10 04:44:00+00	\N	2025-09-09 18:08:32.796+00	2025-09-09 18:08:32.796+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 04:44:49.798074	2025-09-09 18:08:32.797
65	11	General Tasks	\N	Create Quora Accounts		5	completed	Medium	\N	2025-09-10 04:45:00+00	\N	2025-09-09 18:08:36.676+00	2025-09-09 18:08:36.676+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 04:45:35.253878	2025-09-09 18:08:36.678
68	3	General Tasks	\N	Add the keywords to AI, Power BI and Cybersecurity course pages 	<p>Add the keywords to the AI, Power BI, and Cybersecurity pages as per the Keyword Gap report.</p>	5	completed	Medium	\N	2025-09-11 18:13:00+00	\N	2025-09-10 15:28:42.289+00	2025-09-10 15:28:42.289+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 18:14:40.860798	2025-09-10 15:28:42.291
115	10	General Tasks	\N	Blog Release		5	completed	Medium	\N	2025-09-11 12:30:00+00	\N	2025-09-11 12:17:04.888+00	2025-09-11 12:17:04.888+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 10:58:46.839338	2025-09-11 12:17:04.889
71	4	General Tasks	\N	Add one first Section in all product pages with image	<p>For all product page</p><p>Microfiltration System</p><p>Ultrafiltration System</p><p>Nanofiltration System</p><p>Reverse Osmosis System</p><p>Caustic Recovery System</p><p>Lab Scale System</p><p>Tangential Flow Filtration System(TFF)</p><p>Ion Exchange System</p><p>Static columns for Liquid Chromatography (Medium &amp; Low Pressure)</p><p>DAC Columns For Liquid Chromatography (Medium &amp; Low Pressure)</p><p>DAC Columns For Liquid Chromatography (High Pressure)</p><p>Supercritical CO₂ Chromatography</p><p>Supercritical CO₂ Extraction</p>	6	todo	Medium	2025-09-20 04:47:00+00	2025-09-20 13:30:00+00	\N	\N	\N	0	8.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-10 04:51:45.822821	2025-09-10 04:51:54.401
79	3	General Tasks	\N	Come up with new design for the second fold of homepage		5	todo	Medium	2025-09-16 04:47:58.828+00	2025-09-17 04:47:58.828+00	\N	\N	\N	5	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 04:47:58.829585	2025-09-11 04:47:58.829585
81	5	General Tasks	\N	Remove dummy testimonial and content	<ol><li>https://www.eiosys.com/locations/dubai/website-development-service</li><li>https://www.eiosys.com/locations/kalyan/seo-service/</li></ol>	\N	todo	Medium	2025-09-11 04:52:54.772+00	2025-09-11 04:52:54.772+00	\N	\N	\N	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 04:52:54.773655	2025-09-11 04:52:54.773655
72	4	General Tasks	\N	Add one first Section in these product pages with image	1. Reverse Osmosis System\n2. Tangential Flow Filtration System(TFF)\n3. Nanofiltration System\n4. Ion Exchange System\n5. Static columns for Liquid Chromatography (Medium & Low Pressure)	6	todo	Medium	\N	2025-09-12 13:30:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-10 04:52:59.699528	2025-09-10 05:03:38.346
75	13	General Tasks	\N	comparision chart 	<p>Comparison section in pipeline (USPs: in-house guides, giving back to society, pioneers in slum tours, etc.).</p>	\N	todo	Medium	2025-09-10 08:21:43.904+00	2025-09-11 08:21:43.904+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-10 08:21:43.905641	2025-09-10 08:21:43.905641
82	3	General Tasks	\N	Add Testimonials for Cybersecurity course page		5	todo	Medium	\N	2025-09-13 07:06:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 07:06:54.24464	2025-09-11 07:06:54.24464
76	13	General Tasks	\N	Mobile Optimisation	<p><br></p><ul><li>Run PageSpeed Insights; target LCP &lt; 3 sec.</li><li>“Book Now” button to be placed higher (center aligned, primary colour).</li><li>Booking widget to move up → reduce scroll.</li><li>Remove star ratings &amp; address field.</li><li>Aris to suggest further UI/UX fixes.</li></ul><p><br></p>	\N	todo	Medium	2025-09-10 08:21:58.154+00	2025-09-11 08:21:58.154+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-10 08:21:58.155367	2025-09-10 08:21:58.155367
77	7	General Tasks	\N	Change home page meta title of the pages	<ol><li>Home page - Remove cleaningrooms and add anotehr product line </li><li>Meta description. - Trusted by 100+ industries in Mumbai, On-time delivery, etc.</li></ol>	6	todo	Medium	2025-09-11 04:44:04.578+00	2025-09-11 04:44:04.578+00	\N	\N	\N	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 04:44:04.578932	2025-09-11 04:44:04.578932
116	12	General Tasks	\N	Blog Release		5	completed	Medium	\N	2025-09-11 12:59:00+00	\N	2025-09-11 15:38:18.875+00	2025-09-11 15:38:18.875+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 10:59:33.347372	2025-09-11 15:38:18.952
148	2	General Tasks	\N	Share inner sections for October blogs 		5	todo	Medium	\N	2025-09-15 15:45:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 15:46:11.948764	2025-09-11 15:46:11.948764
80	4	General Tasks	\N	Make author bio of Nilesh Badani in camel case		6	completed	Medium	2025-09-11 04:50:27.379+00	2025-09-11 04:50:27.379+00	\N	2025-09-12 04:35:18.123+00	2025-09-12 04:35:18.123+00	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 04:50:27.379891	2025-09-12 04:35:18.123
78	7	General Tasks	\N	Review meta titles and description of Instec India		8	completed	Medium	2025-09-11 04:44:47.499+00	2025-09-11 04:44:47.499+00	\N	2025-09-12 05:11:13.002+00	2025-09-12 05:11:13.002+00	0	0.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-11 04:44:47.499854	2025-09-12 05:11:13.005
74	13	General Tasks	\N	Tour Pages	<p>Blog recommendation section to be added before FAQs.</p><p><br></p><p><br></p>	8	in_progress	Medium	2025-09-19 08:21:25.164+00	2025-09-21 08:21:25.164+00	\N	2025-09-12 05:10:48.766+00	2025-09-12 05:10:48.766+00	9	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-10 08:21:25.165551	2025-09-12 05:10:56.13
73	4	General Tasks	\N	Create 4 home page banners on different products and link them. Remove video		6	todo	Medium	2025-09-10 06:11:09.567+00	2025-09-12 06:11:09.567+00	\N	\N	\N	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-10 06:11:09.568467	2025-09-11 19:55:53.338
70	3	General Tasks	\N	Add Alt text to the images.		5	in_progress	Medium	\N	2025-09-12 18:17:00+00	\N	2025-09-11 15:47:59.311+00	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-09 18:17:23.607531	2025-09-12 04:27:52.636
32	4	General Tasks	\N	Add applications section in few product pages	<ol><li>Caustic Recovery</li><li>Lab Scale</li><li>Tangential flow system</li></ol><p><br></p><p>Submit reindexing once done</p>\n\nHad a conversation with Dr. Parin he explained on call and it is noted and mentioned in the "Membrane System" page	6	in_progress	Medium	\N	\N	\N	2025-09-12 04:35:30.734+00	\N	0	2.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-04 04:36:30.011739	2025-09-12 04:35:30.734
150	2	General Tasks	\N	Reply to all Reviews on GMB		5	todo	Medium	\N	2025-09-12 14:41:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 04:41:48.16457	2025-09-12 04:41:48.16457
153	9	General Tasks	\N	Keyword gap sheet 		\N	todo	Medium	\N	2025-09-16 04:40:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 04:44:52.61802	2025-09-12 04:44:52.61802
154	11	General Tasks	\N	Follow up on blog topic for the September month.		5	todo	Medium	\N	2025-09-12 13:44:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 04:45:18.013136	2025-09-12 04:45:18.013136
155	10	General Tasks	\N	Do the Keyword Gap analysis from Semrush	<p>Do the Keyword Gap analysis from Semrush (missing keywords, pages, and blog topics)</p>	5	todo	Medium	\N	2025-09-15 13:47:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 04:47:39.969428	2025-09-12 04:47:39.969428
156	12	General Tasks	\N	Do the Keyword Gap analysis from Semrush	<p>Do the Keyword Gap analysis from Semrush (missing keywords, pages, and blog topics)</p>	5	todo	Medium	\N	2025-09-15 13:48:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 04:51:02.644738	2025-09-12 04:51:02.644738
157	13	General Tasks	\N	Page gap and keyword gap analysis	<p>perform page gap and keyword gap analysis on monday and tuesday with anish </p>	8	todo	Medium	2025-09-15 05:13:00+00	2025-09-16 05:13:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 05:13:55.253933	2025-09-12 05:13:55.253933
151	2	General Tasks	\N	Check all Social Accounts of Limelight if they have website backlink?		5	completed	Medium	\N	2025-09-12 09:43:00+00	\N	2025-09-12 05:20:00.021+00	2025-09-12 05:20:00.021+00	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 04:43:46.121758	2025-09-12 05:20:00.022
149	4	General Tasks	\N	Keyword gap sheet		\N	todo	Medium	\N	2025-09-16 04:40:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 04:41:06.209997	2025-09-12 04:42:51.807
152	6	General Tasks	\N	Keywords gap sheet and share it		\N	todo	Medium	\N	2025-09-16 04:40:00+00	\N	\N	\N	0	1.000	{}	{}	f	1	\N	1	\N	\N	f	f	\N	f	f	f	{"id":1,"workingHoursStart":"10:00","workingHoursEnd":"19:00","workingDays":["1","2","3","4","5","6"],"offSaturdays":"2nd-4th","holidays":[],"timezone":"Asia/Kolkata","createdAt":"2025-08-29T15:21:47.624Z","updatedAt":"2025-08-29T15:21:47.624Z"}	2025-09-12 04:44:05.712973	2025-09-12 04:44:05.712973
\.


--
-- Data for Name: template_tasks; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.template_tasks (id, template_id, task_list_id, title, description, subtasks, attachments, default_assignee_id, start_after, duration, priority, recurrence, recurrence_frequency, recurrence_end_after, retain_comments, retain_subtasks, create_next_after_closing, reminders, tags, requires_completion_comment, "order", created_at) FROM stdin;
1	1	1	Completion mandatory		{}	{}	1	0	1.000	Medium	None	1	\N	f	f	f	{}	{}	t	0	2025-08-29 15:32:25.930767
2	1	2	Repeat me after completion		{subtask1,subtask2}	{}	\N	0	1.000	Medium	Daily	2	5	f	t	t	{}	{}	f	0	2025-08-29 15:33:01.263237
3	1	2	Repeat for 7 days		{}	{}	\N	0	1.000	Medium	Daily	1	7	t	f	f	{}	{}	f	0	2025-08-29 15:33:16.605826
4	1	1	One time task but no compulsion		{}	{}	\N	0	1.000	Medium	None	1	\N	f	f	f	{}	{}	f	0	2025-08-29 15:33:59.397341
\.


--
-- Data for Name: templates; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.templates (id, name, description, categories, created_by, created_at, updated_at) FROM stdin;
1	Development Init	\N	\N	1	2025-08-29 15:32:06.73361	2025-08-29 15:32:06.73361
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: eiosys_super_app
--

COPY public.users (id, name, email, profile_picture_url, role, departments, is_active, salary, created_at, updated_at) FROM stdin;
1	Mubasshir Pawle	mubasshir@eiosys.com	\N	admin	{Development}	t	0	2025-08-28 16:37:29.49411	2025-08-28 16:37:29.49411
2	Saurabh Mishra	saurabh.mishra@eiosys.com	\N	admin	{SEO,QA}	t	0	2025-08-28 16:37:29.49411	2025-08-28 16:37:29.49411
3	Sandeep Lenka	sandeep.lenka@eiosys.com	\N	admin	{Development}	t	0	2025-08-28 16:37:29.49411	2025-08-28 16:37:29.49411
4	Aris Shaikh	aris.shaikh@eiosys.com	\N	manager	{Development,Design}	t	\N	2025-08-29 15:22:23.216524	2025-08-29 15:22:23.216524
6	Madhu Sahu	madhu.sahu@eiosys.com	\N	admin	{SEO}	t	1	2025-08-31 07:30:40.102893	2025-09-02 04:48:57.352
7	Sanskar Srivastava	sanskar.srivastava@eiosys.com	https://lh3.googleusercontent.com/a/ACg8ocKBsRtQzGG6fTT-tcqS_jSalKL6Xmej6MUJ_kzfDuntkiuH4w=s96-c	admin	{SEO}	t	1	2025-09-01 02:45:37.415706	2025-09-02 04:49:05.959
5	Anish Vasisth	anish.vasisth@eiosys.com	https://lh3.googleusercontent.com/a/ACg8ocJmEhzhv0XzlLTnJvjMys9uGLgHqt9rfZ5WUr8LKIbCNHqScw=s96-c	admin	{SEO}	t	1	2025-08-30 04:37:30.409367	2025-09-02 04:49:12.029
8	Garima	garima@eiosys.com	https://lh3.googleusercontent.com/a/ACg8ocIkYAEYrqdxtK13AJITqS4t8vBxdrHY7fHWKieiHytKwLUdxH6b=s96-c	admin	{SEO}	t	1	2025-09-10 07:33:54.768557	2025-09-10 08:15:21.252
\.


--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE SET; Schema: drizzle; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('drizzle.__drizzle_migrations_id_seq', 1, true);


--
-- Name: business_calendar_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.business_calendar_settings_id_seq', 1, true);


--
-- Name: clients_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.clients_id_seq', 3, true);


--
-- Name: contacts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.contacts_id_seq', 1, true);


--
-- Name: departments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.departments_id_seq', 4, true);


--
-- Name: holidays_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.holidays_id_seq', 27, true);


--
-- Name: project_task_lists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.project_task_lists_id_seq', 3, true);


--
-- Name: projects_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.projects_id_seq', 13, true);


--
-- Name: sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.sessions_id_seq', 158, true);


--
-- Name: task_comments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.task_comments_id_seq', 8, true);


--
-- Name: task_lists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.task_lists_id_seq', 2, true);


--
-- Name: tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.tasks_id_seq', 157, true);


--
-- Name: template_tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.template_tasks_id_seq', 4, true);


--
-- Name: templates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.templates_id_seq', 1, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: eiosys_super_app
--

SELECT pg_catalog.setval('public.users_id_seq', 8, true);


--
-- Name: __drizzle_migrations __drizzle_migrations_pkey; Type: CONSTRAINT; Schema: drizzle; Owner: eiosys_super_app
--

ALTER TABLE ONLY drizzle.__drizzle_migrations
    ADD CONSTRAINT __drizzle_migrations_pkey PRIMARY KEY (id);


--
-- Name: business_calendar_settings business_calendar_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.business_calendar_settings
    ADD CONSTRAINT business_calendar_settings_pkey PRIMARY KEY (id);


--
-- Name: clients clients_email_unique; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_email_unique UNIQUE (email);


--
-- Name: clients clients_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_pkey PRIMARY KEY (id);


--
-- Name: contacts contacts_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.contacts
    ADD CONSTRAINT contacts_pkey PRIMARY KEY (id);


--
-- Name: departments departments_name_unique; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_name_unique UNIQUE (name);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: holidays holidays_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.holidays
    ADD CONSTRAINT holidays_pkey PRIMARY KEY (id);


--
-- Name: project_task_lists project_task_lists_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.project_task_lists
    ADD CONSTRAINT project_task_lists_pkey PRIMARY KEY (id);


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_token_unique; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_token_unique UNIQUE (token);


--
-- Name: task_comments task_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_pkey PRIMARY KEY (id);


--
-- Name: task_lists task_lists_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.task_lists
    ADD CONSTRAINT task_lists_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: template_tasks template_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.template_tasks
    ADD CONSTRAINT template_tasks_pkey PRIMARY KEY (id);


--
-- Name: templates templates_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.templates
    ADD CONSTRAINT templates_pkey PRIMARY KEY (id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: contacts contacts_client_id_clients_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.contacts
    ADD CONSTRAINT contacts_client_id_clients_id_fk FOREIGN KEY (client_id) REFERENCES public.clients(id);


--
-- Name: project_task_lists project_task_lists_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.project_task_lists
    ADD CONSTRAINT project_task_lists_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: projects projects_client_id_clients_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_client_id_clients_id_fk FOREIGN KEY (client_id) REFERENCES public.clients(id);


--
-- Name: projects projects_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: projects projects_template_id_templates_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_template_id_templates_id_fk FOREIGN KEY (template_id) REFERENCES public.templates(id);


--
-- Name: sessions sessions_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: task_comments task_comments_carried_from_task_id_tasks_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_carried_from_task_id_tasks_id_fk FOREIGN KEY (carried_from_task_id) REFERENCES public.tasks(id);


--
-- Name: task_comments task_comments_task_id_tasks_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_task_id_tasks_id_fk FOREIGN KEY (task_id) REFERENCES public.tasks(id);


--
-- Name: task_comments task_comments_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: task_lists task_lists_template_id_templates_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.task_lists
    ADD CONSTRAINT task_lists_template_id_templates_id_fk FOREIGN KEY (template_id) REFERENCES public.templates(id);


--
-- Name: tasks tasks_assignee_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_assignee_id_users_id_fk FOREIGN KEY (assignee_id) REFERENCES public.users(id);


--
-- Name: tasks tasks_parent_task_id_tasks_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_parent_task_id_tasks_id_fk FOREIGN KEY (parent_task_id) REFERENCES public.tasks(id);


--
-- Name: tasks tasks_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: tasks tasks_project_task_list_id_project_task_lists_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_project_task_list_id_project_task_lists_id_fk FOREIGN KEY (project_task_list_id) REFERENCES public.project_task_lists(id);


--
-- Name: template_tasks template_tasks_default_assignee_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.template_tasks
    ADD CONSTRAINT template_tasks_default_assignee_id_users_id_fk FOREIGN KEY (default_assignee_id) REFERENCES public.users(id);


--
-- Name: template_tasks template_tasks_task_list_id_task_lists_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.template_tasks
    ADD CONSTRAINT template_tasks_task_list_id_task_lists_id_fk FOREIGN KEY (task_list_id) REFERENCES public.task_lists(id);


--
-- Name: template_tasks template_tasks_template_id_templates_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.template_tasks
    ADD CONSTRAINT template_tasks_template_id_templates_id_fk FOREIGN KEY (template_id) REFERENCES public.templates(id);


--
-- Name: templates templates_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: eiosys_super_app
--

ALTER TABLE ONLY public.templates
    ADD CONSTRAINT templates_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- PostgreSQL database dump complete
--

\unrestrict YNkx9F0lxPkUOojOExk13VD6PbFFx8TU3clFa264Lm4zjcxyey06Pmj8iPGDbAr

