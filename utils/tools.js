// 下载文件
export function oneClickDownload(url) {
	// 下载文件资源到本地
	uni.downloadFile({
		url: url, // 后端返回的线上文件路径
		success: function(res) {
			if (res.statusCode === 200) {
				// 文件到本地
				uni.saveFile({
					tempFilePath: res.tempFilePath, //临时路径
					success: function(data) {
						var savedFilePath = data.savedFilePath
						// 在app端执行
						// #ifdef APP-PLUS
						let osname = plus.os.name
						// 如果是安卓的话弹出提示
						if (osname == 'Android') {
							uni.showToast({
								icon: 'none',
								mask: true,
								title: '保存成功',
								duration: 1000
							})
						}
						// #endif
						//ios手机直接打开文件，手动存储文件到手机，Android手机从根目录创建文件夹，保存文件并改名
						setTimeout(() => {
							//打开文档查看
							uni.openDocument({
								filePath: data.savedFilePath,
								success: function(ress) {
									console.log("成功打开文件")
								},
								fail() {
									console.log("打开文件失败")
								}
							})
						}, 1000)
					}
				})
				console.log('下载成功');
			}
		},
		fail: function(res) {
			console.log(res.errMsg);
		},
		complete: function(res) {
			console.log(res.statusCode);
		},
		progress: function(res) {
			console.log('下载进度' + res.progress);
		}
	});
}
// 逆地理编码
export async function getAddressByCoordinate(position) {
	const {
		longitude,
		latitude
	} = position
	const key = '1b26964df358c90ef81d647a3249c5ff'; // 高德地图key
	const url = `https://restapi.amap.com/v3/geocode/regeo?key=${key}&location=${longitude},${latitude}`;
 
	try {
		const data = await new Promise((resolve, reject) => {
			uni.request({
				url,
				success: (res) => {
					console.log(res);
					// console.log(res.data.regeocode);
					if (res.data && res.data.regeocode) {
						const {
							province,
							city,
							district,
							township,
							streetNumber
						} = res.data.regeocode.addressComponent
						let temp = province + city + district + township + streetNumber.street + streetNumber.number
						return resolve(temp)
					}
				},
				fail: (error) => {
					reject(error)
				}
			});
		})
		return data
	} catch (error) {
		console.error(error)
	}
}
// 将返回的流数据转换为url
export function getObjectURL(file, type) {
  return window.URL.createObjectURL(new Blob([file], { type }))
}
