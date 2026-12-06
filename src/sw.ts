/// <reference lib="webworker" />
import { precacheAndRoute } from "workbox-precaching";
import { clientsClaim } from "workbox-core";


declare const self: ServiceWorkerGlobalScope;

self.skipWaiting();
clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener("push", (event)=>{
	let payload: any = {};
	try {
		payload = event.data?.json()??{};
	} catch {
		payload = {title: "Dispensa", body: event.data?.text()??""};
	}

	const n = payload.notification ?? payload.data ?? payload; 
	event.waitUntil(
		self.registration.showNotification(n.title ?? "Dispensa", {
			body: n.body?? "", 
			icon: "/pwa-192x192.png",
		})
	); 
}); 

self.addEventListener("notificationclick", (event)=>{
	event.notification.close();
	event.waitUntil(
		self.clients.matchAll({type:'window', includeUncontrolled:true})
					.then((wins)=>wins.length > 0 ? wins[0].navigate("/").then((client)=>client?.focus()) : self.clients.openWindow("/")
				),
	);
});