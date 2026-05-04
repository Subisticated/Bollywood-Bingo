import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BadgeIndianRupee,
  Crown,
  Dices,
  Film,
  Globe2,
  LockKeyhole,
  Moon,
  Play,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Users,
  Wand2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

type Room = {
  id: number;
  code: string;
  title: string;
  theme: string;
  visibility: "public" | "private";
  hostName: string;
  hostMode: "random" | "manual";
  status: "waiting" | "live";
  maxPlayers: number;
  playerCount: number;
  calledNumbers: number[];
};

type Player = {
  id: number;
  handle: string;
  city: string;
  country: string;
  level: number;
  points: number;
  wins: number;
  gamesPlayed: number;
  unlockTier: string;
};

type Plan = {
  id: number;
  key: string;
  name: string;
  durationDays: number;
  gamesUnlocked: number;
  priceLabel: string;
  benefits: string[];
};

const variants = [
  { name: "Classic 90", badge: "Free first play", unlocked: true },
  { name: "Shaadi Sangeet", badge: "30-day unlock", unlocked: true },
  { name: "Antakshari Bingo", badge: "VIP", unlocked: false },
  { name: "Cricket Interval", badge: "VIP", unlocked: false },
  { name: "Founder Premieres", badge: "Founder", unlocked: false },
];

const achievements = [
  { icon: Trophy, label: "Full House", value: "+500 pts" },
  { icon: Sparkles, label: "Early Five", value: "+120 pts" },
  { icon: Star, label: "Weekend Streak", value: "2x bonus" },
  { icon: Crown, label: "Host Hero", value: "+80 pts" },
];

const ticketRows = [
  [4, null, 16, null, 31, null, 58, null, 77],
  [null, 9, null, 22, 39, 44, null, 63, null],
  [2, null, 19, null, 36, null, 61, null, 88],
];

function Logo() {
  return (
    <svg aria-label="BollyBingo logo" viewBox="0 0 48 48" className="h-10 w-10 text-primary" fill="none">
      <path d="M10 15.5 24 7l14 8.5v17L24 41l-14-8.5v-17Z" stroke="currentColor" strokeWidth="2.5" />
      <path d="M17 18h10.2c3.7 0 6.1 2 6.1 5.1 0 3.2-2.3 5-6.2 5H17V18Z" stroke="currentColor" strokeWidth="2.5" />
      <path d="M18 18v10M25 18v10M32 20.5l6-3.5v14l-6-3.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M14 10.5 11.5 6M34 10.5 36.5 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    document.documentElement.classList.toggle("dark");
    setDark(document.documentElement.classList.contains("dark"));
  };
  return (
    <Button variant="outline" size="icon" onClick={toggle} data-testid="button-toggle-theme" aria-label="Toggle color theme">
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

function useRoomData() {
  return useQuery<Room[]>({ queryKey: ["/api/rooms"], refetchInterval: 3500 });
}

function useLeaderboard() {
  return useQuery<Player[]>({ queryKey: ["/api/leaderboard"] });
}

function usePlans() {
  return useQuery<Plan[]>({ queryKey: ["/api/plans"] });
}

function Home() {
  const { toast } = useToast();
  const { data: rooms = [], isLoading: roomsLoading } = useRoomData();
  const { data: players = [] } = useLeaderboard();
  const { data: plans = [] } = usePlans();
  const [activeRoomCode, setActiveRoomCode] = useState("BOLLY90");
  const [joinCode, setJoinCode] = useState("DIWALI");
  const [manualNumber, setManualNumber] = useState("45");
  const [hostMode, setHostMode] = useState<"random" | "manual">("random");
  const [selectedPlan, setSelectedPlan] = useState("first_free");
  const [createState, setCreateState] = useState({
    title: "Friday Filmy Adda",
    theme: "Retro songs and dialogue prompts",
    visibility: "private" as "public" | "private",
    hostName: "You",
  });

  const activeRoom = rooms.find((room) => room.code === activeRoomCode) ?? rooms[0];
  const lastCall = activeRoom?.calledNumbers.at(-1);

  const callMutation = useMutation({
    mutationFn: async () => {
      if (!activeRoom) throw new Error("Pick a room first");
      const response = await apiRequest("POST", `/api/rooms/${activeRoom.code}/call`, {
        mode: hostMode,
        number: hostMode === "manual" ? Number(manualNumber) : undefined,
      });
      return response.json();
    },
    onSuccess: (room: Room) => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms"] });
      setActiveRoomCode(room.code);
      toast({ title: `Number ${room.calledNumbers.at(-1)} called`, description: `${room.title} board updated for everyone.` });
    },
    onError: (error: Error) => toast({ title: "Could not call that number", description: error.message, variant: "destructive" }),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/rooms", {
        ...createState,
        code: createState.title.split(" ").map((word) => word[0]).join("").slice(0, 6).toUpperCase() + Math.floor(Math.random() * 10),
        hostMode,
        maxPlayers: createState.visibility === "public" ? 100 : 40,
      });
      return response.json();
    },
    onSuccess: (room: Room) => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms"] });
      setActiveRoomCode(room.code);
      toast({ title: "Room created", description: `${room.code} is ready to invite players.` });
    },
  });

  const markedCount = useMemo(() => {
    if (!activeRoom) return 0;
    return ticketRows.flat().filter((n): n is number => typeof n === "number").filter((n) => activeRoom.calledNumbers.includes(n)).length;
  }, [activeRoom]);

  const levelProgress = selectedPlan === "founder" ? 100 : selectedPlan.startsWith("vip") ? 76 : selectedPlan === "monthly" ? 44 : 18;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.14),transparent_34rem),hsl(var(--background))] text-foreground">
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/88 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">BollyBingo</p>
              <p className="text-sm text-muted-foreground">Global private and public Housie rooms</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="hidden sm:inline-flex" data-testid="badge-global-online">
              <Globe2 className="mr-1 h-3 w-3" /> 23 countries online
            </Badge>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-10">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }} className="space-y-6">
          <Card className="border-card-border bg-card/95">
            <CardContent className="p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <Badge data-testid="badge-free-first-game">First game free</Badge>
                <Badge variant="outline" data-testid="badge-private-public">Private and public rooms</Badge>
                <Badge variant="outline" data-testid="badge-founder-life">Founder lifetime unlock</Badge>
              </div>
              <h1 className="max-w-3xl text-xl font-black leading-tight tracking-tight sm:text-[2rem]">
                Bollywood bingo nights for families, fan clubs, wedding groups and diaspora game tables.
              </h1>
              <p className="mt-4 max-w-2xl text-base text-muted-foreground">
                Host a 90-number game, invite players by code, call numbers randomly or pick any uncalled number at will, and reward play with points, levels, stats and premium unlocks.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button onClick={() => document.getElementById("game")?.scrollIntoView({ behavior: "smooth" })} data-testid="button-start-playing">
                  <Play className="mr-2 h-4 w-4" /> Start playing
                </Button>
                <Button variant="outline" onClick={() => document.getElementById("host")?.scrollIntoView({ behavior: "smooth" })} data-testid="button-host-game">
                  <Radio className="mr-2 h-4 w-4" /> Host a room
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-4">
            {achievements.map((item) => (
              <Card key={item.label} className="bg-card/90" data-testid={`card-achievement-${item.label.replace(/\s/g, "-").toLowerCase()}`}>
                <CardContent className="flex items-center gap-3 p-4">
                  <item.icon className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-semibold">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.value}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>

        <Card id="game" className="border-card-border bg-card/95">
          <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle className="text-lg">Live game table</CardTitle>
              <p className="text-sm text-muted-foreground">Join as a player, watch calls, and mark your ticket.</p>
            </div>
            <Badge variant={activeRoom?.status === "live" ? "default" : "secondary"} data-testid="status-active-room">
              {activeRoom?.status ?? "loading"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <div className="space-y-2">
                <Label htmlFor="join-code">Private room code</Label>
                <Input id="join-code" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} data-testid="input-join-code" />
              </div>
              <Button className="self-end" variant="outline" onClick={() => setActiveRoomCode(joinCode)} data-testid="button-join-room">
                Join code
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {(roomsLoading ? [] : rooms).map((room) => (
                <button
                  key={room.code}
                  className={`rounded-lg border p-3 text-left transition ${activeRoomCode === room.code ? "border-primary bg-primary/10" : "border-border bg-background/70"} hover-elevate active-elevate-2`}
                  onClick={() => setActiveRoomCode(room.code)}
                  data-testid={`button-room-${room.code}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold">{room.title}</p>
                    {room.visibility === "private" ? <LockKeyhole className="h-4 w-4 text-muted-foreground" /> : <Users className="h-4 w-4 text-muted-foreground" />}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{room.playerCount}/{room.maxPlayers} players · {room.code}</p>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-background/70 p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold" data-testid="text-active-room-title">{activeRoom?.title}</p>
                  <p className="text-xs text-muted-foreground">{activeRoom?.theme} · Hosted by {activeRoom?.hostName}</p>
                </div>
                <div className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">
                  <p className="text-xs uppercase tracking-[0.2em]">Last call</p>
                  <p className="text-lg font-black" data-testid="text-last-call">{lastCall ?? "—"}</p>
                </div>
              </div>
              <div className="grid grid-cols-9 gap-1">
                {ticketRows.flatMap((row, rowIndex) =>
                  row.map((number, colIndex) => {
                    const marked = number !== null && activeRoom?.calledNumbers.includes(number);
                    return (
                      <div
                        key={`${rowIndex}-${colIndex}`}
                        className={`flex aspect-square items-center justify-center rounded-md border text-sm font-bold ${
                          number === null
                            ? "border-transparent bg-muted/35"
                            : marked
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card"
                        }`}
                        data-testid={`cell-ticket-${rowIndex}-${colIndex}`}
                      >
                        {number ?? ""}
                      </div>
                    );
                  })
                )}
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between gap-3 text-sm">
                  <span>{markedCount}/15 marked</span>
                  <span>Early Five, Lines, Corners, Full House</span>
                </div>
                <Progress value={(markedCount / 15) * 100} data-testid="progress-ticket-marked" />
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-8 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card id="host" className="bg-card/95">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Wand2 className="h-5 w-5 text-primary" /> Host console</CardTitle>
            <p className="text-sm text-muted-foreground">Switch between fair random calling and deliberate manual calling for themed shows.</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-2">
              <Button variant={hostMode === "random" ? "default" : "outline"} onClick={() => setHostMode("random")} data-testid="button-random-mode">
                <Dices className="mr-2 h-4 w-4" /> Random
              </Button>
              <Button variant={hostMode === "manual" ? "default" : "outline"} onClick={() => setHostMode("manual")} data-testid="button-manual-mode">
                <Film className="mr-2 h-4 w-4" /> Manual pick
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <div className="space-y-2">
                <Label htmlFor="manual-number">Manual number, 1-90</Label>
                <Input id="manual-number" type="number" min="1" max="90" value={manualNumber} onChange={(e) => setManualNumber(e.target.value)} data-testid="input-manual-number" />
              </div>
              <Button className="self-end" onClick={() => callMutation.mutate()} disabled={callMutation.isPending || !activeRoom} data-testid="button-call-number">
                Call number
              </Button>
            </div>
            <div className="rounded-lg border border-border bg-background/70 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Called board</p>
              <div className="mt-3 grid grid-cols-10 gap-1">
                {Array.from({ length: 90 }, (_, index) => index + 1).map((n) => (
                  <span
                    key={n}
                    className={`rounded px-1.5 py-1 text-center text-xs ${activeRoom?.calledNumbers.includes(n) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                    data-testid={`number-board-${n}`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/95">
          <CardHeader>
            <CardTitle className="text-lg">Create a public or private game</CardTitle>
            <p className="text-sm text-muted-foreground">Founders can host locked versions while invited players get temporary access inside that room.</p>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="room-title">Room title</Label>
              <Input id="room-title" value={createState.title} onChange={(e) => setCreateState({ ...createState, title: e.target.value })} data-testid="input-room-title" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="host-name">Host name</Label>
              <Input id="host-name" value={createState.hostName} onChange={(e) => setCreateState({ ...createState, hostName: e.target.value })} data-testid="input-host-name" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="room-theme">Game theme</Label>
              <Input id="room-theme" value={createState.theme} onChange={(e) => setCreateState({ ...createState, theme: e.target.value })} data-testid="input-room-theme" />
            </div>
            <div className="grid grid-cols-2 gap-2 md:col-span-2">
              <Button variant={createState.visibility === "private" ? "default" : "outline"} onClick={() => setCreateState({ ...createState, visibility: "private" })} data-testid="button-private-room">Private</Button>
              <Button variant={createState.visibility === "public" ? "default" : "outline"} onClick={() => setCreateState({ ...createState, visibility: "public" })} data-testid="button-public-room">Public</Button>
            </div>
            <Button className="md:col-span-2" onClick={() => createMutation.mutate()} disabled={createMutation.isPending} data-testid="button-create-room">
              <Plus className="mr-2 h-4 w-4" /> Create room
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="bg-card/95">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><BadgeIndianRupee className="h-5 w-5 text-primary" /> Premium unlock model</CardTitle>
            <p className="text-sm text-muted-foreground">Designed around first-game-free conversion, 30-day unlocks, six-month VIP bundles and founder lifetime access.</p>
          </CardHeader>
          <CardContent>
            <Tabs value={selectedPlan} onValueChange={setSelectedPlan}>
              <TabsList className="grid h-auto grid-cols-2 gap-1 md:grid-cols-5" data-testid="tabs-pricing">
                {plans.map((plan) => (
                  <TabsTrigger key={plan.key} value={plan.key} data-testid={`tab-plan-${plan.key}`}>{plan.name.split(" ")[0]}</TabsTrigger>
                ))}
              </TabsList>
              {plans.map((plan) => (
                <TabsContent key={plan.key} value={plan.key} className="mt-4">
                  <div className="rounded-xl border border-border bg-background/70 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="text-lg font-black">{plan.name}</h2>
                        <p className="text-sm text-muted-foreground">{plan.gamesUnlocked >= 999 ? "All games forever" : `${plan.gamesUnlocked} game unlock${plan.gamesUnlocked > 1 ? "s" : ""} · ${plan.durationDays} days`}</p>
                      </div>
                      <Badge data-testid="badge-plan-price">{plan.priceLabel}</Badge>
                    </div>
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {plan.benefits.map((benefit) => (
                        <li key={benefit} className="flex items-center gap-2 text-sm">
                          <ShieldCheck className="h-4 w-4 text-primary" /> {benefit}
                        </li>
                      ))}
                    </ul>
                    <Separator className="my-4" />
                    <div className="space-y-2">
                      <div className="flex justify-between gap-3 text-sm">
                        <span>Unlock strength</span>
                        <span>{levelProgress}%</span>
                      </div>
                      <Progress value={levelProgress} data-testid="progress-unlock-strength" />
                    </div>
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        <Card className="bg-card/95">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Trophy className="h-5 w-5 text-primary" /> Player stats</CardTitle>
            <p className="text-sm text-muted-foreground">Leaderboards keep casual players returning after family nights and events.</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {players.map((player, index) => (
              <div key={player.id} className="rounded-lg border border-border bg-background/70 p-3" data-testid={`row-player-${player.id}`}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold">{index + 1}. {player.handle}</p>
                    <p className="text-xs text-muted-foreground">{player.city}, {player.country} · Level {player.level}</p>
                  </div>
                  <Badge variant={player.unlockTier === "founder" ? "default" : "secondary"}>{player.unlockTier.replace("_", " ")}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <span>{player.points.toLocaleString()} pts</span>
                  <span>{player.wins} wins</span>
                  <span>{player.gamesPlayed} games</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

export default Home;
